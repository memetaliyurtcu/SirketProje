"use client"

import type React from "react"

import { useState } from "react"
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface FormState {
  status: "idle" | "loading" | "success" | "error"
  message?: string
  errors?: Record<string, string>
}

export default function ContactForm() {
  const t = useTranslations('ContactForm')
  const [formState, setFormState] = useState<FormState>({ status: "idle" })
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormState({ status: "loading" })

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (response.ok) {
        setFormState({ status: "success", message: t("success") })
        setFormData({ name: "", email: "", message: "" })
      } else {
        setFormState({
          status: "error",
          message: data.error || t("error"),
          errors: data.errors,
        })
      }
    } catch (error) {
      setFormState({
        status: "error",
        message: t("networkError"),
      })
    }
  }

  if (formState.status === "success") {
    return (
      <Alert className="border-primary/50 bg-primary/5">
        <CheckCircle2 className="w-5 h-5 text-primary" />
        <AlertDescription className="text-foreground">{formState.message}</AlertDescription>
      </Alert>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {formState.status === "error" && formState.message && (
        <Alert variant="destructive">
          <AlertCircle className="w-5 h-5" />
          <AlertDescription>{formState.message}</AlertDescription>
        </Alert>
      )}

      {/* Honeypot - hidden from users */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="absolute opacity-0 pointer-events-none"
        aria-hidden="true"
      />

      <div className="grid sm:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label htmlFor="name">{t("nameLabel")}</Label>
          <Input
            id="name"
            placeholder={t("namePlaceholder")}
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
            minLength={2}
            maxLength={100}
            className={formState.errors?.name ? "border-destructive" : ""}
          />
          {formState.errors?.name && <p className="text-destructive text-sm">{formState.errors.name}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">{t("emailLabel")}</Label>
          <Input
            id="email"
            type="email"
            placeholder={t("emailPlaceholder")}
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            required
            maxLength={254}
            className={formState.errors?.email ? "border-destructive" : ""}
          />
          {formState.errors?.email && <p className="text-destructive text-sm">{formState.errors.email}</p>}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="message">{t("messageLabel")}</Label>
        <Textarea
          id="message"
          placeholder={t("messagePlaceholder")}
          value={formData.message}
          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
          required
          minLength={10}
          maxLength={5000}
          rows={6}
          className={formState.errors?.message ? "border-destructive" : ""}
        />
        {formState.errors?.message && <p className="text-destructive text-sm">{formState.errors.message}</p>}
        <p className="text-xs text-muted-foreground text-right">{formData.message.length}/5000</p>
      </div>

      <Button type="submit" disabled={formState.status === "loading"} className="w-full sm:w-auto">
        {formState.status === "loading" ? (
          <>
            <Loader2 className="mr-2 w-4 h-4 animate-spin" />
            {t("sending")}
          </>
        ) : (
            t("sendMessage")
        )}
      </Button>
    </form>
  )
}

