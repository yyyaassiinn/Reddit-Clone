import { useState } from "react";
import "./PostAI.css";

function PostAI({ postId, initialSummary = "", initialTranslation = "" }) {
    // summary state
    const [summary, setSummary] = useState(initialSummary);
    const [summaryOpen, setSummaryOpen] = useState(false);
    const [summaryLoading, setSummaryLoading] = useState(false);
    const [summaryError, setSummaryError] = useState("");

    // translate state
    const [translation, setTranslation] = useState(initialTranslation);
    const [translationOpen, setTranslationOpen] = useState(false);
    const [translateLoading, setTranslateLoading] = useState(false);
    const [translateError, setTranslateError] = useState("");

    // Calls POST /api/posts/:id/<action> and returns { data } or { error }
    async function callAI(action) {
        try {
            const res = await fetch(`/api/posts/${postId}/${action}`, { method: "POST" });
            const data = await res.json();
            if (!res.ok) return { error: data.error || "Something went wrong" };
            return { data };
        } catch {
            return { error: "Couldn't reach the server" };
        }
    }

    async function handleSummarize() {
        // already have it → just show / hide it, no new request
        if (summary) {
            setSummaryOpen(!summaryOpen);
            return;
        }
        setSummaryLoading(true);
        setSummaryError("");
        const { data, error } = await callAI("summarize");
        if (error) {
            setSummaryError(error);
        } else {
            setSummary(data.summary);
            setSummaryOpen(true);
        }
        setSummaryLoading(false);
    }

    async function handleTranslate() {
        if (translation) {
            setTranslationOpen(!translationOpen);
            return;
        }
        setTranslateLoading(true);
        setTranslateError("");
        const { data, error } = await callAI("translate");
        if (error) {
            setTranslateError(error);
        } else {
            setTranslation(data.translation);
            setTranslationOpen(true);
        }
        setTranslateLoading(false);
    }

    // button texts
    let summaryLabel = "✨ Summarize";
    if (summaryLoading) summaryLabel = "Summarizing…";
    else if (summary && summaryOpen) summaryLabel = "Hide summary";
    else if (summary) summaryLabel = "✨ Show summary";

    let translateLabel = "🌐 Translate";
    if (translateLoading) translateLabel = "Translating…";
    else if (translation && translationOpen) translateLabel = "Hide translation";
    else if (translation) translateLabel = "🌐 Show translation";

    return (
        <div className="post-ai">
            <div className="post-ai__buttons">
                <button
                    type="button"
                    className="post-ai__button"
                    onClick={handleSummarize}
                    disabled={summaryLoading}
                >
                    {summaryLabel}
                </button>
                <button
                    type="button"
                    className="post-ai__button"
                    onClick={handleTranslate}
                    disabled={translateLoading}
                >
                    {translateLabel}
                </button>
            </div>

            {summary && summaryOpen && (
                <div className="post-ai__box">
                    <span className="post-ai__label">AI summary</span>
                    <p>{summary}</p>
                </div>
            )}
            {summaryError && <p className="post-ai__error">{summaryError}</p>}

            {translation && translationOpen && (
                <div className="post-ai__box post-ai__box--translate">
                    <span className="post-ai__label">Translated to English by AI</span>
                    <p>{translation}</p>
                </div>
            )}
            {translateError && <p className="post-ai__error">{translateError}</p>}
        </div>
    );
}

export default PostAI;