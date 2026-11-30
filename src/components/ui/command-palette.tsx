"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";

const commands=[
  ["Home","/"],["Friends","/friends"],["Match history","/history"],["Leaderboard","/leaderboard"],["Personal statistics","/profile/stats"],["Account and cosmetics","/profile/settings"],["Practice","/practice"],["Daily Duel","/daily"],["Private duel","/duel/new"]
] as const;

export function CommandPalette(){
  const router=useRouter(),path=usePathname();
  const dialog=useRef<HTMLDialogElement>(null);
  const input=useRef<HTMLInputElement>(null);
  const [query,setQuery]=useState("");
  const filtered=commands.filter(([label])=>label.toLowerCase().includes(query.trim().toLowerCase()));
  useEffect(()=>{
    function open(){
      if(document.querySelector(".profile-overlay")) return;
      const node=dialog.current;
      if(!node || node.open)return;
      setQuery("");node.showModal();input.current?.focus();
    }
    function keyboard(event:KeyboardEvent){
      if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==="k"&&!event.repeat){
        if(document.querySelector(".profile-overlay"))return;
        event.preventDefault();open();
      }
    }
    function requested(){window.requestAnimationFrame(open);}
    window.addEventListener("keydown",keyboard);window.addEventListener("quickduel:open-command",requested);
    return()=>{window.removeEventListener("keydown",keyboard);window.removeEventListener("quickduel:open-command",requested);};
  },[]);
  useEffect(()=>{dialog.current?.close();},[path]);
  function go(href:string){dialog.current?.close();router.push(href);}
  return <dialog ref={dialog} className="qd-command-dialog" aria-label="Quick actions" onClick={event=>{if(event.target===event.currentTarget)dialog.current?.close();}}>
    <div className="qd-command-inner">
      <div className="qd-command-heading"><strong>Quick actions</strong><button type="button" aria-label="Close quick actions" onClick={()=>dialog.current?.close()}>×</button></div>
      <input ref={input} value={query} onChange={event=>setQuery(event.target.value)} aria-label="Search actions" placeholder="Go to…" onKeyDown={event=>{if(event.key==="Enter"&&filtered.length){event.preventDefault();go(filtered[0][1]);}}}/>
      <div className="qd-command-list">{filtered.map(([name,href])=><button type="button" key={href} onClick={()=>go(href)}>{name}<span aria-hidden="true">↗</span></button>)}{!filtered.length&&<p>No matching actions.</p>}</div>
    </div>
  </dialog>;
}
