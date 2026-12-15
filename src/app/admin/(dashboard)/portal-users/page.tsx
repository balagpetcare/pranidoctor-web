"use client";
import { useEffect, useState } from "react";
export default function PortalUsersPage() { const [state,setState]=useState<"loading"|"ready">("loading"); useEffect(()=>setState("ready"),[]); return <main className="container-fluid py-4"><h1 className="h3">পোর্টাল ব্যবহারকারী</h1>{state === "loading" ? <div className="card p-4">লোড হচ্ছে...</div> : <div className="card p-4">কোনো ব্যবহারকারী পাওয়া যায়নি।</div>}</main> }
