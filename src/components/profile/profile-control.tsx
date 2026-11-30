"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import type { PublicProfile } from "@/types/database";
import { loadSupabaseBrowserClient } from "@/lib/supabase/lazy-client";
import { PlayerAvatar } from "@/components/ui/player-avatar";
import { ProfileDrawer } from "./profile-drawer";

export function ProfileControl() {
  const pathname=usePathname();
  const [openPath,setOpenPath]=useState<string|null>(null);
  const open=openPath===pathname;
  const [user,setUser]=useState<User|null>(null);
  const [profile,setProfile]=useState<PublicProfile|null>(null);
  useEffect(()=>{
    let active=true;
    let unsubscribe:(()=>void)|undefined;
    let generation=0;
    let currentUser:User|null=null;
    async function refresh(sessionUser:User|null){
      const ticket=++generation;
      if(!active)return;
      currentUser=sessionUser;
      setUser(sessionUser);
      setProfile(previous => previous?.id === sessionUser?.id ? previous : null);
      if(!sessionUser)return;
      try{
        const response=await fetch("/api/profile",{cache:"no-store"});
        const body=await response.json();
        if(active&&ticket===generation&&response.ok)setProfile(body.data);
      }catch{/* Profile remains unavailable. */}
    }
    const refreshProfile=()=>void refresh(currentUser);
    window.addEventListener("quickduel:refresh-profile",refreshProfile);
    void loadSupabaseBrowserClient().then(async client=>{
      if(!active||!client)return;
      const result=await client.auth.getSession();
      if(!active)return;
      void refresh(result.data.session?.user??null);
      const {data}=client.auth.onAuthStateChange((event,session)=>{
        if(event!=="INITIAL_SESSION")window.setTimeout(()=>void refresh(session?.user??null),0);
      });
      unsubscribe=()=>data.subscription.unsubscribe();
    }).catch(()=>{});
    return()=>{active=false;unsubscribe?.();window.removeEventListener("quickduel:refresh-profile",refreshProfile);};
  },[]);
  useEffect(()=>{
    const refresh=()=>{setOpenPath(pathname);};
    window.addEventListener("quickduel:open-profile",refresh);
    return()=>window.removeEventListener("quickduel:open-profile",refresh);
  },[pathname]);
  return <>
    <button type="button" className="profile-chip qd-profile-control" aria-label="Player profile" aria-haspopup="dialog" aria-expanded={open} title={profile?.display_name ?? "Player profile"} onClick={()=>setOpenPath(pathname)}><PlayerAvatar name={profile?.display_name ?? "QD"} code={profile?.public_code} accent={profile?.accent_colour} frame={profile?.equipped_cosmetics?.profile_frame} /><b>{profile?.display_name ?? "Profile"}</b></button>
    {open&&<ProfileDrawer key={`${profile?.id??user?.id??"guest"}:${profile?"profile":"initial"}`} open profile={profile} user={user} onClose={()=>setOpenPath(null)} onUpdated={next=>{setProfile(next);window.dispatchEvent(new CustomEvent("quickduel:profile-updated",{detail:next}));}} onSignedOut={()=>{setUser(null);setProfile(null);setOpenPath(null);}}/>}
  </>;
}
