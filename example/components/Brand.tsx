/// <reference types="vite/client" />
import React from "react";
import logo from "../assets/brand/structured-text-small.svg";
import "./brand.css";

export function Brand({ context }: { context?: string }) {
  return (
    <div className="st-site-brand">
      <a className="st-site-brand__link" href="./index.html" aria-label="Structured Text 首页">
        <img src={logo} width={36} height={36} alt="" aria-hidden="true" />
        <span className="st-site-brand__name">Structured Text</span>
      </a>
      {context && <span className="st-site-brand__context">{context}</span>}
    </div>
  );
}
