const UA='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148';
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json;charset=utf-8','access-control-allow-origin':'*'}});
const clean=s=>s?s.replace(/\\u002F/g,'/').replace(/\\\//g,'/').replace(/&amp;/g,'&'):s;
async function txt(u,h={}){const r=await fetch(u,{redirect:'follow',headers:{'user-agent':UA,...h}});return{url:r.url,text:await r.text(),status:r.status}}
function meta(t,p){const m=t.match(new RegExp('property=["\\']'+p+'["\\'][^>]*content=["\\']([^"\\']+)'))||t.match(new RegExp('content=["\\']([^"\\']+)["\\'][^>]*property=["\\']'+p));return m?clean(m[1]):''}
function findVideo(t){let m=t.match(/https?:[^"'\\\s<>]+?\.(?:mp4|m3u8)(?:\?[^"'\\\s<>]*)?/i);if(m)return clean(m[0]);m=t.match(/"(?:play_addr|playAddr|video_url|url)"\s*:\s*\{[^}]*?"url_list"\s*:\s*\[\s*"([^"]+)"/);return m?clean(m[1]):''}
export async function onRequestGet({request}){
try{
const raw=new URL(request.url).searchParams.get('url')||'';
const um=raw.match(/https?:\/\/[^\s，。]+/);if(!um)return J({ok:false,error:'请粘贴有效链接'},400);
let url=um[0].replace(/[）)】]+$/,'');
let platform=/douyin|iesdouyin/.test(url)?'抖音':/kuaishou|kwai/.test(url)?'快手':/bilibili|b23\.tv/.test(url)?'哔哩哔哩':/xiaohongshu|xhslink/.test(url)?'小红书':/weibo/.test(url)?'微博':'其他';
if(platform==='哔哩哔哩'){
let bv=(url.match(/BV[0-9A-Za-z]+/)||[])[0];
if(!bv){const r=await txt(url);bv=(r.url.match(/BV[0-9A-Za-z]+/)||r.text.match(/BV[0-9A-Za-z]+/)||[])[0]}
if(!bv)throw Error('未找到BV号');
const h={'user-agent':'Mozilla/5.0','referer':'https://www.bilibili.com/','cookie':'buvid3='+crypto.randomUUID()+'infoc'};
const v=await(await fetch('https://api.bilibili.com/x/web-interface/view?bvid='+bv,{headers:h})).json();
if(v.code!==0)throw Error(v.message||'B站接口失败');
const cid=v.data.cid;
const p=await(await fetch('https://api.bilibili.com/x/player/playurl?bvid='+bv+'&cid='+cid+'&qn=80&fnval=1&fnver=0&fourk=1',{headers:h})).json();
const durl=p.data&&p.data.durl&&p.data.durl[0]&&p.data.durl[0].url;
if(!durl)throw Error('未获取到B站直链');
return J({ok:true,platform,title:v.data.title,cover:v.data.pic,video:durl});
}
const page=await txt(url);
let video=meta(page.text,'og:video')||meta(page.text,'og:video:url')||findVideo(page.text);
let title=meta(page.text,'og:title')||((page.text.match(/<title[^>]*>([^<]+)/)||[])[1]||'解析成功');
let cover=meta(page.text,'og:image');
if(!video&&platform==='抖音'){
const id=(page.url.match(/video\/(\d+)/)||page.text.match(/aweme_id["\\':\s]+(\d{10,})/)||[])[1];
if(id){const api=await txt('https://www.iesdouyin.com/web/api/v2/aweme/iteminfo/?item_ids='+id);video=findVideo(api.text);try{const d=JSON.parse(api.text);const it=d.item_list&&d.item_list[0];if(it){title=it.desc||title;cover=it.video&&it.video.cover&&it.video.cover.url_list[0]||cover;video=it.video&&it.video.play_addr&&it.video.play_addr.url_list[0]||video}}catch(e){}}
}
if(video)video=video.replace('playwm','play');
if(!video)throw Error(platform+'暂未解析到直链，链接可能已失效或需登录');
return J({ok:true,platform,title,cover,video});
}catch(e){return J({ok:false,error:e.message||'解析失败'},500)}
}
