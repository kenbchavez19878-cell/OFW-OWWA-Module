"use client";

import * as React from "react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      style={
        {
          "--normal-bg":     "#1e293b",   /* slate-800 — dark background */
          "--normal-text":   "#f8fafc",   /* slate-50  — white text      */
          "--normal-border": "#334155",   /* slate-700                   */
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
