"use client";

import { useEffect, useRef, useState } from "react";

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface ISpeechRecognition extends EventTarget {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onstart: ((this: ISpeechRecognition, ev: Event) => void) | null;
  onend: ((this: ISpeechRecognition, ev: Event) => void) | null;
  onerror: ((this: ISpeechRecognition, ev: SpeechRecognitionErrorEvent) => void) | null;
  onresult: ((this: ISpeechRecognition, ev: SpeechRecognitionEvent) => void) | null;
}

interface IWindow extends Window {
  SpeechRecognition?: new () => ISpeechRecognition;
  webkitSpeechRecognition?: new () => ISpeechRecognition;
}

type ApiResult = {
  transcript?: string;
  answer?: string;
  matches?: Array<unknown>;
  error?: string;
};

export default function Home() {
  const [isListening, setIsListening] = useState(false);
  const [status, setStatus] = useState("กำลังตรวจสอบเบราว์เซอร์...");
  const [result, setResult] = useState<ApiResult>({});

  const recognitionRef = useRef<ISpeechRecognition | null>(null);

  useEffect(() => {
    const _window = window as unknown as IWindow;

    const SpeechRecognitionConstructor =
      _window.SpeechRecognition || _window.webkitSpeechRecognition;

    if (!SpeechRecognitionConstructor) {
      setStatus("เบราว์เซอร์นี้ไม่รองรับ Web Speech API (แนะนำ Chrome เท่านั้น)");
      return;
    }

    setStatus("พร้อมพูด");

    const rec = new SpeechRecognitionConstructor();
    rec.lang = "th-TH";
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      setIsListening(true);
      setStatus("กำลังฟัง... พูดคำถามได้เลย");
    };

    rec.onend = () => {
      setIsListening(false);
      setStatus("หยุดฟังแล้ว");
    };

    rec.onerror = (e: SpeechRecognitionErrorEvent) => {
      setIsListening(false);
      setStatus(`เกิดข้อผิดพลาด: ${e.error || "unknown"}`);
      setResult({ error: e.error || "speech error" });
    };

    rec.onresult = async (event: SpeechRecognitionEvent) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      setStatus("ได้ข้อความแล้ว กำลังส่งไปถามระบบ...");
      setResult({ transcript });

      try {
        const resp = await fetch("/api/voice", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: transcript }),
        });

        if (!resp.ok) throw new Error("Network response was not ok");

        const data: ApiResult = await resp.json();
        setResult(data);
        setStatus(data.error ? "เกิดข้อผิดพลาด" : "เสร็จสิ้น");
      } catch (err) {
        setStatus("เกิดข้อผิดพลาดในการเชื่อมต่อ Server");
        setResult({ error: String(err) });
      }
    };

    recognitionRef.current = rec;

    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  function start() {
    setResult({});
    try {
      recognitionRef.current?.start();
    } catch {
      console.warn("Speech recognition already started");
    }
  }

  function stop() {
    recognitionRef.current?.stop();
  }

  return (
    <main className="min-h-screen bg-gray-950 text-gray-100 flex flex-col items-center px-4 py-16 relative overflow-hidden">

      {/* Background blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-violet-700 opacity-20 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -right-32 w-80 h-80 bg-cyan-500 opacity-15 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-lg flex flex-col items-center gap-12">

        <div className="text-center">
          <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest uppercase text-cyan-400 bg-cyan-950 border border-cyan-800 rounded-full px-4 py-1.5 mb-5">
            <span className={`w-1.5 h-1.5 rounded-full bg-cyan-400 ${isListening ? "animate-pulse" : ""}`} />
            Voice Q&amp;A · AI Powered
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight bg-linear-to-br from-gray-100 via-violet-400 to-cyan-400 bg-clip-text text-transparent mb-3">
            IT Shop<br />Voice Q&amp;A
          </h1>
          <p className="text-sm text-gray-400 leading-relaxed">
            กดเริ่มแล้วพูด เช่น{" "}
            <span className="text-cyan-400 font-medium">มี SSD 1TB ไหม ราคาเท่าไหร่</span>
          </p>
        </div>


        <div className="flex flex-col items-center gap-6">

 
          <div className="relative flex items-center justify-center w-36 h-36">
            {isListening && (
              <>
                <span className="absolute inset-0 rounded-full border border-cyan-400 opacity-50 animate-ping" />
                <span className="absolute -inset-5 rounded-full border border-cyan-400 opacity-25 animate-ping" style={{ animationDelay: "0.35s" }} />
                <span className="absolute -inset-10 rounded-full border border-cyan-400 opacity-10 animate-ping" style={{ animationDelay: "0.7s" }} />
              </>
            )}

            <button
              onClick={isListening ? stop : start}
              aria-label={isListening ? "หยุดฟัง" : "เริ่มพูด"}
              className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 shadow-xl
                ${isListening
                  ? "bg-gray-900 border-2 border-cyan-500 shadow-cyan-900"
                  : "bg-gray-800 border-2 border-gray-700 hover:border-violet-500 hover:shadow-violet-900 hover:scale-105 active:scale-95"
                }`}
            >
              {isListening ? (
                <span className="w-7 h-7 rounded-md bg-rose-500 shadow-lg" />
              ) : (
                <svg
                  className="w-9 h-9 text-gray-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="9" y="2" width="6" height="12" rx="3" />
                  <path d="M5 10a7 7 0 0 0 14 0" />
                  <line x1="12" y1="19" x2="12" y2="22" />
                  <line x1="9" y1="22" x2="15" y2="22" />
                </svg>
              )}
            </button>
          </div>


          <div className="flex items-center gap-1 h-6">
            {[0, 80, 160, 240, 320, 400, 480].map((delay, i) => (
              <span
                key={i}
                className={`w-1 rounded-full transition-all duration-300 ${
                  isListening ? "bg-cyan-400 animate-bounce" : "bg-gray-700 h-1"
                }`}
                style={isListening ? { animationDelay: `${delay}ms`, height: `${8 + (i % 3) * 8}px` } : {}}
              />
            ))}
          </div>

    
          <div className={`flex items-center gap-2 px-4 py-2 rounded-full border text-sm transition-all duration-300 ${
            isListening
              ? "bg-cyan-950 border-cyan-800 text-cyan-400"
              : "bg-gray-900 border-gray-800 text-gray-400"
          }`}>
            <span className={`w-2 h-2 rounded-full shrink-0 ${
              isListening ? "bg-cyan-400 animate-pulse" : "bg-gray-600"
            }`} />
            {status}
          </div>

  
          {!isListening ? (
            <button
              onClick={start}
              className="px-8 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 active:scale-95 text-white text-sm font-medium transition-all duration-200 shadow-lg"
            >
              เริ่มพูด
            </button>
          ) : (
            <button
              onClick={stop}
              className="px-8 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 active:scale-95 text-white text-sm font-medium transition-all duration-200 shadow-lg"
            >
              หยุด
            </button>
          )}
        </div>

    
        <div className="w-full flex flex-col gap-4">

      
          <div className={`rounded-2xl border p-5 bg-gray-900 transition-all duration-300 ${
            result.transcript ? "border-violet-700" : "border-gray-800"
          }`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg bg-violet-950 border border-violet-800 flex items-center justify-center text-sm">
                🎙️
              </div>
              <span className="text-xs font-bold tracking-widest uppercase text-gray-500">
                ข้อความที่ถอดเสียง
              </span>
            </div>
            <div className="h-px bg-gray-800 mb-4" />
            <p className={`text-sm leading-relaxed ${result.transcript ? "text-gray-100" : "text-gray-600 italic"}`}>
              {result.transcript ?? "รอรับเสียง..."}
            </p>
          </div>

  
          <div className={`rounded-2xl border p-5 bg-gray-900 transition-all duration-300 ${
            result.answer ? "border-cyan-800" : "border-gray-800"
          }`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg bg-cyan-950 border border-cyan-900 flex items-center justify-center text-sm">
                🤖
              </div>
              <span className="text-xs font-bold tracking-widest uppercase text-gray-500">
                คำตอบ
              </span>
            </div>
            <div className="h-px bg-gray-800 mb-4" />
            <p className={`text-sm leading-relaxed ${result.answer ? "text-gray-100" : "text-gray-600 italic"}`}>
              {result.answer ?? "รอรับคำตอบจากระบบ..."}
            </p>
            {result.error && (
              <p className="mt-3 text-xs text-rose-400 flex items-center gap-1.5">
                <span>⚠</span> {result.error}
              </p>
            )}
          </div>
        </div>


        <p className="text-xs text-gray-600 text-center">
          รองรับ <span className="text-orange-400 font-medium">Chrome</span> เท่านั้น · ภาษา Thai (th-TH)
        </p>

      </div>
    </main>
  );
}