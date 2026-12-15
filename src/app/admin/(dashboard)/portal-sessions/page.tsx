"use client";
import { useEffect, useState } from "react";
export default function PortalSessionsPage() { const [state,setState]=useState<"loading"|"ready">("loading"); useEffect(()=>setState("ready"),[]); return <main className="container-fluid py-4"><h1 className="h3">সক্রিয় সেশন</h1>{state === "loading" ? <div className="card p-4">লোড হচ্ছে...</div> : <div className="card p-4">কোনো সক্রিয় সেশন পাওয়া যায়নি।</div>}</main> }
