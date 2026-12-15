"use client";
import { useEffect, useState } from "react";
export default function PortalTicketsPage() { const [state,setState]=useState<"loading"|"ready">("loading"); useEffect(()=>setState("ready"),[]); return <main className="container-fluid py-4"><h1 className="h3">পোর্টাল টিকেট</h1>{state === "loading" ? <div className="card p-4">লোড হচ্ছে...</div> : <div className="card p-4">কোনো পোর্টাল টিকেট পাওয়া যায়নি।</div>}</main> }
