"use client";
import { useState } from "react";

import { useQueryClient } from "@tanstack/react-query";

import {
  ArrowRight,
  ChevronDown,
  CheckCircle2,
  Globe,
  Layers3,
  Loader2,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";

import { post } from "@/lib/api";

import { Button } from "./ui/button";

import { Logo, Avatar } from "./shared";

export function Login() {
  const client = useQueryClient();
  const [busy, setBusy] = useState(false),
    [showLogin, setShowLogin] = useState(false),
    [error, setError] = useState("");
  async function start(role = "owner") {
    setBusy(true);
    setError("");
    try {
      await post("/auth/demo", { role });
      await client.invalidateQueries({ queryKey: ["me"] });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function login(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await post("/auth/login", {
        email: form.get("email"),
        password: form.get("password"),
      });
      await client.invalidateQueries();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="login-page">
      <div className="login-story">
        <Logo />
        <div className="login-main">
          <span className="eyebrow">
            <span className="live-dot" /> A LITTLE LESS CHAOS. A LOT MORE
            CLARITY.
          </span>
          <h1>
            Your business.
            <br />
            One workspace.
            <br />
            <em>Perfectly in sync.</em>
          </h1>
          <p>
            Projects, people and progress — connected in a secure workspace
            built around your business.
          </p>
          <div className="login-proof">
            <ShieldCheck size={22} />
            <div>
              <strong>Your workspace is yours alone</strong>
              <span>Real tenant isolation. Verified on every request.</span>
            </div>
          </div>
        </div>
        <span className="login-footer">
          Demo Project — Developed by BIT-WOLF
        </span>
        <div className="orbit-art" aria-hidden="true">
          <div />
          <div />
          <div />
          <Layers3 size={70} />
        </div>
      </div>
      <main className="login-panel">
        <div className="login-box">
          <span className="mini-label">MEET WORKSPACEOS</span>
          <h2>Good work starts here.</h2>
          <p>
            Explore a complete business workspace with realistic data and room
            to make it your own.
          </p>
          <div className="demo-orgs">
            <div>
              <Avatar name="Apex Technologies" />
              <span>
                <strong>Apex Technologies</strong>
                <small>Technology & engineering</small>
              </span>
              <CheckCircle2 size={18} />
            </div>
            <div>
              <Avatar name="Vertex Consulting" index={1} />
              <span>
                <strong>Vertex Consulting</strong>
                <small>Strategy & consulting</small>
              </span>
            </div>
            <div>
              <Avatar name="Nova Digital Solutions" index={3} />
              <span>
                <strong>Nova Digital Solutions</strong>
                <small>Creative & digital</small>
              </span>
            </div>
          </div>
          <Button className="try-demo" onClick={() => start()} disabled={busy}>
            {busy ? (
              <>
                <Loader2 size={18} className="spin" /> Preparing your private
                demo…
              </>
            ) : (
              <>
                Try Live Demo <ArrowRight size={18} />
              </>
            )}
          </Button>
          <p className="demo-note">
            <LockKeyhole size={13} /> No signup. Private demo. No real payments
            or emails.
          </p>
          <div className="login-divider">
            <span>Or explore with a different role</span>
          </div>
          <div className="role-buttons">
            {["manager", "staff", "viewer"].map((role) => (
              <Button
                key={role}
                variant="outline"
                onClick={() => start(role)}
                disabled={busy}
              >
                {role}
              </Button>
            ))}
          </div>
          <button
            className="text-link login-toggle"
            onClick={() => setShowLogin(!showLogin)}
          >
            {showLogin
              ? "Hide sign in"
              : "Sign in with demo or platform credentials"}{" "}
            <ChevronDown size={13} />
          </button>
          {showLogin && (
            <form onSubmit={login} className="record-form">
              <label className="field">
                <span>Email</span>
                <input
                  name="email"
                  type="email"
                  required
                  defaultValue="owner@workspaceos.demo"
                />
              </label>
              <label className="field">
                <span>Password</span>
                <input name="password" type="password" required />
              </label>
              <small>Demo password: WorkspaceDemo2026!</small>
              <Button disabled={busy}>Sign in</Button>
            </form>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="login-bottom">
            <Globe size={14} /> Three independent businesses. One secure
            platform.
          </div>
        </div>
      </main>
    </div>
  );
}
