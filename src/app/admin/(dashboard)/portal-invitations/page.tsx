"use client";
import { useEffect, useState } from "react";
export default function PortalAdminList({ title }: { title: string }) { const [state,setState]=useState<"loading"|"ready"|"error">("loading"); useEffect(()=>{setState("ready")},[]); return <main className="container-fluid py-4"><h1 className="h3">{title}</h1>{state === "loading" ? <div className="card p-4">লোড হচ্ছে...</div> : null}{state === "error" ? <div className="card p-4">তথ্য লোড করা যায়নি।</div> : null}{state === "ready" ? <div className="card p-4"><p className="mb-0">কোনো তথ্য পাওয়া যায়নি।</p></div> : null}</main> }
