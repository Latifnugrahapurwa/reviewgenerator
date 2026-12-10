"use client";

import React, { useEffect, useRef, useState } from "react";

interface InlineEditableTextProps {
  value: string;
  onChange: (nextValue: string) => void;
  enabled?: boolean;
  multiline?: boolean;
  className?: string;
  as?: "span" | "div" | "p" | "h1" | "h2";
  placeholder?: string;
}

export function InlineEditableText({
  value,
  onChange,
  enabled = true,
  multiline = false,
  className = "",
  as = "span",
  placeholder = "Click to edit...",
}: InlineEditableTextProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  if (!enabled) {
    const Tag = as;
    return <Tag className={className}>{value || placeholder}</Tag>;
  }

  if (editing) {
    const commit = () => {
      setEditing(false);
      if (draft !== value) {
        onChange(draft);
      }
    };

    const handleKeyDown = (
      e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
      if (e.key === "Escape") {
        setDraft(value);
        setEditing(false);
      } else if (e.key === "Enter" && !multiline) {
        e.preventDefault();
        commit();
      } else if (e.key === "Enter" && multiline && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        commit();
      }
    };

    if (multiline) {
      return (
        <textarea
          ref={(el) => {
            inputRef.current = el;
          }}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={handleKeyDown}
          rows={Math.max(2, Math.min(6, Math.ceil(draft.length / 65)))}
          className={`w-full rounded border border-amber-500 bg-amber-50/95 px-1.5 py-1 text-slate-900 outline-none focus:ring-2 focus:ring-amber-400 ${className}`}
        />
      );
    }

    return (
      <input
        ref={(el) => {
          inputRef.current = el;
        }}
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={handleKeyDown}
        className={`w-full rounded border border-amber-500 bg-amber-50/95 px-1.5 py-0.5 text-slate-900 outline-none focus:ring-2 focus:ring-amber-400 ${className}`}
      />
    );
  }

  const Tag = as;
  return (
    <Tag
      onClick={(e: React.MouseEvent) => {
        e.stopPropagation();
        setEditing(true);
      }}
      title="Klik untuk edit langsung"
      className={`inline-edit-hover transition-colors ${className}`}
    >
      {value || <span className="italic opacity-50">{placeholder}</span>}
    </Tag>
  );
}
