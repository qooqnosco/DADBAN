/**
 * هوک مدیریت وضعیت و ارتباط با API ماژول «کارشناسی هوشمند»
 * پشتیبانی از اجرای ساختاریافته JSON، اجرای جریانی SSE، ثبت بازخورد در بانک تجارب و دریافت تاریخچه ممیزی.
 */

import { useCallback, useRef, useState } from "react";
import type {
  DeterministicFactPack,
  RetrievedExperiencePrecedent,
  RetrievedLegalCitation,
  SmartAppraisalAnalyzeRequest,
  SmartAppraisalFeedbackRequest,
  SmartAppraisalHistoryItem,
  SmartAppraisalStructuredAnalysis,
} from "../../server/smartAppraisal/types";

export type SmartAppraisalStageEvent = {
  step: string;
  label: string;
  fact_pack?: DeterministicFactPack;
  retrieved_laws?: RetrievedLegalCitation[];
  retrieved_experiences?: RetrievedExperiencePrecedent[];
};

export interface SmartAppraisalErrorState {
  detail: string;
  code?: string;
  fact_pack?: DeterministicFactPack;
  retrieved_laws?: RetrievedLegalCitation[];
  retrieved_experiences?: RetrievedExperiencePrecedent[];
}

const apiBase = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

export function useSmartAppraisal(
  apiRequest: (path: string, init?: RequestInit) => Promise<any>
) {
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [stageLog, setStageLog] = useState<SmartAppraisalStageEvent[]>([]);
  const [streamPreview, setStreamPreview] = useState("");
  const [analysis, setAnalysis] = useState<SmartAppraisalStructuredAnalysis | null>(null);
  const [errorState, setErrorState] = useState<SmartAppraisalErrorState | null>(null);
  const [history, setHistory] = useState<SmartAppraisalHistoryItem[]>([]);
  const [feedbackSaving, setFeedbackSaving] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const loadHistory = useCallback(async () => {
    try {
      const data = await apiRequest("/api/v1/smart-appraisal/history/");
      if (Array.isArray(data?.items)) {
        setHistory(data.items);
      }
    } catch {
      /* تاریخچه اختیاری است */
    }
  }, [apiRequest]);

  const cancelActiveRun = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setLoading(false);
    setStreaming(false);
  }, []);

  const runAnalyzeJson = useCallback(
    async (payload: SmartAppraisalAnalyzeRequest): Promise<SmartAppraisalStructuredAnalysis | null> => {
      setLoading(true);
      setStreaming(false);
      setErrorState(null);
      setStageLog([
        {
          step: "starting",
          label:
            payload.engine_preference === "deterministic_local"
              ? "در حال اجرای موتور قواعد قطعی و بازیابی زمان‌مند قوانین..."
              : "در حال ساخت FactPack قطعی، بازیابی قوانین زمان‌مند و استدلال مدل زبانی...",
        },
      ]);

      try {
        const res = await fetch(`${apiBase}/api/v1/smart-appraisal/analyze/`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setErrorState({
            detail: String(data?.detail || `خطای سرور (${res.status})`),
            code: data?.code,
            fact_pack: data?.fact_pack,
            retrieved_laws: data?.retrieved_laws,
            retrieved_experiences: data?.retrieved_experiences,
          });
          return null;
        }
        const typed = data as SmartAppraisalStructuredAnalysis;
        setAnalysis(typed);
        setStageLog([
          {
            step: "done",
            label: "تحلیل ساختاریافته با موفقیت تکمیل و توسط گاردریل‌های کارشناسی بررسی شد.",
            fact_pack: typed.fact_pack,
            retrieved_laws: typed.retrieved_laws,
            retrieved_experiences: typed.retrieved_experiences,
          },
        ]);
        void loadHistory();
        return typed;
      } catch (err: any) {
        setErrorState({
          detail: err?.message || "خطا در برقراری ارتباط با سرویس کارشناسی هوشمند.",
        });
        return null;
      } finally {
        setLoading(false);
      }
    },
    [loadHistory]
  );

  const runAnalyzeStream = useCallback(
    async (payload: SmartAppraisalAnalyzeRequest): Promise<SmartAppraisalStructuredAnalysis | null> => {
      cancelActiveRun();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setStreaming(true);
      setErrorState(null);
      setStreamPreview("");
      setStageLog([
        { step: "init", label: "شروع پایپ‌لاین ۵لایه کارشناسی هوشمند (حالت جریانی زنده)..." },
      ]);

      try {
        const res = await fetch(`${apiBase}/api/v1/smart-appraisal/analyze-stream/`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          const data = await res.json().catch(() => ({}));
          setErrorState({
            detail: String(data?.detail || `خطا در شروع استریم (${res.status})`),
            code: data?.code,
            fact_pack: data?.fact_pack,
            retrieved_laws: data?.retrieved_laws,
            retrieved_experiences: data?.retrieved_experiences,
          });
          return null;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";
        let finalResult: SmartAppraisalStructuredAnalysis | null = null;

        const processBlock = (block: string) => {
          const lines = block.split("\n");
          let eventName = "message";
          const dataLines: string[] = [];
          for (const line of lines) {
            if (line.startsWith("event:")) {
              eventName = line.slice(6).trim();
            } else if (line.startsWith("data:")) {
              dataLines.push(line.slice(5).trim());
            }
          }
          if (dataLines.length === 0) return;
          const rawJson = dataLines.join("\n");
          let parsed: any;
          try {
            parsed = JSON.parse(rawJson);
          } catch {
            return;
          }

          if (eventName === "stage") {
            setStageLog((prev) => [...prev, parsed as SmartAppraisalStageEvent]);
          } else if (eventName === "chunk") {
            const chunkText = String(parsed?.text || "");
            if (chunkText) {
              setStreamPreview((prev) => (prev + chunkText).slice(-4000));
            }
          } else if (eventName === "done") {
            finalResult = parsed as SmartAppraisalStructuredAnalysis;
            setAnalysis(finalResult);
          } else if (eventName === "error") {
            setErrorState({
              detail: String(parsed?.detail || "خطا در اجرای جریانی مدل زبانی."),
              code: parsed?.code,
              fact_pack: parsed?.fact_pack,
              retrieved_laws: parsed?.retrieved_laws,
              retrieved_experiences: parsed?.retrieved_experiences,
            });
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let sepIdx = buffer.indexOf("\n\n");
          while (sepIdx !== -1) {
            const block = buffer.slice(0, sepIdx).trim();
            buffer = buffer.slice(sepIdx + 2);
            if (block) processBlock(block);
            sepIdx = buffer.indexOf("\n\n");
          }
        }
        if (buffer.trim()) {
          processBlock(buffer.trim());
        }

        if (finalResult) {
          void loadHistory();
        }
        return finalResult;
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          setErrorState({
            detail: err?.message || "اتصال جریانی با سرور قطع شد.",
          });
        }
        return null;
      } finally {
        abortRef.current = null;
        setLoading(false);
        setStreaming(false);
      }
    },
    [cancelActiveRun, loadHistory]
  );

  const submitFeedback = useCallback(
    async (payload: SmartAppraisalFeedbackRequest) => {
      setFeedbackSaving(true);
      try {
        return await apiRequest("/api/v1/smart-appraisal/feedback/", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      } finally {
        setFeedbackSaving(false);
      }
    },
    [apiRequest]
  );

  return {
    loading,
    streaming,
    stageLog,
    streamPreview,
    analysis,
    errorState,
    history,
    feedbackSaving,
    loadHistory,
    cancelActiveRun,
    runAnalyzeJson,
    runAnalyzeStream,
    submitFeedback,
  };
}
