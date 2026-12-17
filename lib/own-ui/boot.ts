// Runs in the page before the shop's own code. Outside Telegram it does
// nothing. Inside, it does what TelegramProvider does for our own pages: opens
// the product a channel post's button names (`startapp=p_<id>`), takes the
// full height, and makes Telegram's back arrow go back in the shop.
//
// Written by hand for old phones: no build step touches it.

import { createHash } from "node:crypto";

export const BOOT = `(function(){
var KEY="kpos:telegram",data=null,seen=false;
try{data=new URLSearchParams(location.hash.slice(1)).get("tgWebAppData");seen=sessionStorage.getItem(KEY)==="1";if(data)sessionStorage.setItem(KEY,"1")}catch(e){}
if(!data&&!seen)return;
if(location.pathname==="/"||location.pathname==="/tg"){
var start=/^p_([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.exec(new URLSearchParams(data||"").get("start_param")||"");
history.replaceState(history.state,"",(start?"/products/"+start[1].toLowerCase():"/")+location.search+location.hash)}
var sdk=document.createElement("script");
sdk.src="https://telegram.org/js/telegram-web-app.js";
sdk.onload=function(){
var app=window.Telegram&&window.Telegram.WebApp;if(!app)return;
app.ready();app.expand();try{app.disableVerticalSwipes()}catch(e){}
var arrow=app.BackButton;if(!arrow)return;
var show=function(){if(location.pathname==="/")arrow.hide();else arrow.show()};
arrow.onClick(function(){var from=location.href;history.back();setTimeout(function(){if(location.href===from)location.replace("/")},400)});
["pushState","replaceState"].forEach(function(name){var was=history[name];history[name]=function(){var r=was.apply(this,arguments);show();return r}});
addEventListener("popstate",show);show()};
document.head.appendChild(sdk)})()`;

/** Lets exactly this script run in the page, and no other inline one. */
export const BOOT_HASH = `'sha256-${createHash("sha256").update(BOOT).digest("base64")}'`;
