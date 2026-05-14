"use client"

import { useEffect, useRef, forwardRef, useImperativeHandle, useState } from "react"
import { ref as storageRefFn, uploadBytes, getDownloadURL } from "firebase/storage"
import { storage } from "@/lib/client"
import "quill/dist/quill.snow.css"

export interface QuillEditorRef {
  getContent: () => string
  setContent: (content: string) => void
}

interface QuillEditorProps {
  defaultValue?: string
  placeholder?: string
  onChange?: (content: string) => void
  uploadPath?: string // Path in Firebase Storage for images
}

// Helper to convert base64 to blob
function base64ToBlob(base64: string): Blob | null {
  try {
    const parts = base64.split(",")
    if (parts.length !== 2) return null

    const match = parts[0].match(/:(.*?);/)
    if (!match) return null

    const mime = match[1]
    const bstr = atob(parts[1])
    const n = bstr.length
    const u8arr = new Uint8Array(n)

    for (let i = 0; i < n; i++) {
      u8arr[i] = bstr.charCodeAt(i)
    }

    return new Blob([u8arr], { type: mime })
  } catch {
    return null
  }
}

// Helper to get file extension from mime type
function getExtFromMime(mime: string): string {
  const map: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/gif": "gif",
    "image/webp": "webp",
    "image/svg+xml": "svg",
  }
  return map[mime] || "png"
}

const QuillEditor = forwardRef<QuillEditorRef, QuillEditorProps>(
  ({ defaultValue = "", placeholder = "Write something...", onChange, uploadPath = "editor-images" }, ref) => {
    const editorRef = useRef<HTMLDivElement>(null)
    const quillInstanceRef = useRef<any>(null)
    const [isInitialized, setIsInitialized] = useState(false)
    const [uploading, setUploading] = useState(false)

    // Process content to upload any base64 images to Firebase Storage
    const processBase64Images = async (html: string): Promise<string> => {
      const doc = new DOMParser().parseFromString(html, "text/html")
      const images = doc.querySelectorAll("img")

      for (const img of images) {
        const src = img.getAttribute("src")
        if (!src || !src.startsWith("data:image/")) continue

        try {
          const blob = base64ToBlob(src)
          if (!blob) continue

          const ext = getExtFromMime(blob.type)
          const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`
          const storageRef = storageRefFn(storage, `${uploadPath}/${fileName}`)

          await uploadBytes(storageRef, blob)
          const url = await getDownloadURL(storageRef)

          img.setAttribute("src", url)
        } catch (error) {
          console.error("Failed to upload image:", error)
        }
      }

      return doc.body.innerHTML
    }

    useImperativeHandle(ref, () => ({
      getContent: () => {
        if (quillInstanceRef.current) {
          return quillInstanceRef.current.root.innerHTML
        }
        return ""
      },
      setContent: (content: string) => {
        if (quillInstanceRef.current) {
          quillInstanceRef.current.root.innerHTML = content
        }
      },
    }))

    useEffect(() => {
      // Prevent double initialization
      if (isInitialized || quillInstanceRef.current || !editorRef.current) return

      // Check if Quill was already initialized on this element
      if (editorRef.current.querySelector(".ql-editor")) return

      const initQuill = async () => {
        const Quill = (await import("quill")).default

        // Double-check after async import
        if (quillInstanceRef.current || !editorRef.current) return
        if (editorRef.current.querySelector(".ql-editor")) return

        const quill = new Quill(editorRef.current, {
          theme: "snow",
          placeholder,
          modules: {
            toolbar: {
              container: [
                [{ header: [1, 2, 3, false] }],
                ["bold", "italic", "underline", "strike"],
                [{ list: "ordered" }, { list: "bullet" }],
                ["blockquote", "code-block"],
                ["link", "image"],
                [{ align: [] }],
                ["clean"],
              ],
              handlers: {
                // Custom image handler to upload to Firebase Storage
                image: function () {
                  const input = document.createElement("input")
                  input.setAttribute("type", "file")
                  input.setAttribute("accept", "image/*")
                  input.click()

                  input.onchange = async () => {
                    const file = input.files?.[0]
                    if (!file) return

                    setUploading(true)
                    try {
                      const ext = file.name.split(".").pop() || "png"
                      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`
                      const storageRef = storageRefFn(storage, `${uploadPath}/${fileName}`)

                      await uploadBytes(storageRef, file)
                      const url = await getDownloadURL(storageRef)

                      // Insert image URL at cursor position
                      const range = quill.getSelection(true)
                      quill.insertEmbed(range.index, "image", url)
                      quill.setSelection(range.index + 1)
                    } catch (error) {
                      console.error("Failed to upload image:", error)
                      alert("Failed to upload image. Please try again.")
                    } finally {
                      setUploading(false)
                    }
                  }
                },
              },
            },
          },
        })

        if (defaultValue) {
          quill.root.innerHTML = defaultValue
        }

        quill.on("text-change", async () => {
          const content = quill.root.innerHTML

          // Check if there are any base64 images that need uploading
          if (content.includes("data:image/")) {
            setUploading(true)
            try {
              const processed = await processBase64Images(content)
              if (processed !== content) {
                quill.root.innerHTML = processed
              }
              onChange?.(processed)
            } catch (error) {
              console.error("Error processing images:", error)
              onChange?.(content)
            } finally {
              setUploading(false)
            }
          } else {
            onChange?.(content)
          }
        })

        quillInstanceRef.current = quill
        setIsInitialized(true)
      }

      initQuill()
    }, [isInitialized, placeholder, defaultValue, onChange, uploadPath])

    // Cleanup on unmount
    useEffect(() => {
      return () => {
        if (quillInstanceRef.current) {
          quillInstanceRef.current = null
        }
      }
    }, [])

    return (
      <div className="quill-wrapper relative">
        {uploading && (
          <div className="absolute inset-0 bg-background/50 z-10 flex items-center justify-center rounded-lg">
            <div className="text-sm text-muted-foreground flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              Uploading image...
            </div>
          </div>
        )}
        <div ref={editorRef} className="min-h-[200px]" />
        <style jsx global>{`
          /* Base Quill Styles */
          .quill-wrapper .ql-container {
            font-size: 1rem;
            border-bottom-left-radius: 0.5rem;
            border-bottom-right-radius: 0.5rem;
            background: hsl(var(--background));
          }
          .quill-wrapper .ql-toolbar {
            border-top-left-radius: 0.5rem;
            border-top-right-radius: 0.5rem;
            background: hsl(var(--muted));
          }
          .quill-wrapper .ql-editor {
            min-height: 200px;
            background: hsl(var(--background));
            color: hsl(var(--foreground));
          }
          .quill-wrapper .ql-editor img {
            max-width: 100%;
            height: auto;
            border-radius: 0.5rem;
          }
          .quill-wrapper .ql-editor.ql-blank::before {
            color: hsl(var(--muted-foreground));
            font-style: normal;
          }
          
          /* Dark Theme - Toolbar */
          .dark .quill-wrapper .ql-toolbar {
            border-color: hsl(var(--border));
            background: hsl(var(--muted));
          }
          .dark .quill-wrapper .ql-toolbar button {
            color: hsl(var(--foreground));
          }
          .dark .quill-wrapper .ql-toolbar button:hover {
            color: hsl(var(--primary));
          }
          .dark .quill-wrapper .ql-toolbar button.ql-active {
            color: hsl(var(--primary));
          }
          .dark .quill-wrapper .ql-toolbar .ql-stroke {
            stroke: hsl(var(--foreground));
          }
          .dark .quill-wrapper .ql-toolbar .ql-fill {
            fill: hsl(var(--foreground));
          }
          .dark .quill-wrapper .ql-toolbar button:hover .ql-stroke {
            stroke: hsl(var(--primary));
          }
          .dark .quill-wrapper .ql-toolbar button:hover .ql-fill {
            fill: hsl(var(--primary));
          }
          .dark .quill-wrapper .ql-toolbar button.ql-active .ql-stroke {
            stroke: hsl(var(--primary));
          }
          .dark .quill-wrapper .ql-toolbar button.ql-active .ql-fill {
            fill: hsl(var(--primary));
          }
          
          /* Dark Theme - Picker (dropdowns) */
          .dark .quill-wrapper .ql-picker {
            color: hsl(var(--foreground));
          }
          .dark .quill-wrapper .ql-picker-label {
            color: hsl(var(--foreground));
          }
          .dark .quill-wrapper .ql-picker-label::before {
            color: hsl(var(--foreground));
          }
          .dark .quill-wrapper .ql-picker-label .ql-stroke {
            stroke: hsl(var(--foreground));
          }
          .dark .quill-wrapper .ql-picker-options {
            background: hsl(var(--popover));
            border-color: hsl(var(--border));
          }
          .dark .quill-wrapper .ql-picker-item {
            color: hsl(var(--foreground));
          }
          .dark .quill-wrapper .ql-picker-item:hover {
            color: hsl(var(--primary));
            background: hsl(var(--muted));
          }
          .dark .quill-wrapper .ql-picker-item.ql-selected {
            color: hsl(var(--primary));
          }
          
          /* Dark Theme - Container */
          .dark .quill-wrapper .ql-container {
            border-color: hsl(var(--border));
            background: hsl(var(--background));
          }
          .dark .quill-wrapper .ql-editor {
            color: hsl(var(--foreground));
            background: hsl(var(--background));
          }
          .dark .quill-wrapper .ql-editor.ql-blank::before {
            color: hsl(var(--muted-foreground));
          }
          
          /* Dark Theme - Code Block */
          .dark .quill-wrapper .ql-editor pre.ql-syntax {
            background: hsl(var(--muted));
            color: hsl(var(--foreground));
            border: 1px solid hsl(var(--border));
          }
          
          /* Dark Theme - Blockquote */
          .dark .quill-wrapper .ql-editor blockquote {
            border-left-color: hsl(var(--primary));
            color: hsl(var(--muted-foreground));
          }
          
          /* Dark Theme - Links */
          .dark .quill-wrapper .ql-editor a {
            color: hsl(var(--primary));
          }
          
          /* Tooltip styling */
          .dark .quill-wrapper .ql-tooltip {
            background: hsl(var(--popover));
            border-color: hsl(var(--border));
            color: hsl(var(--foreground));
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.3);
          }
          .dark .quill-wrapper .ql-tooltip input[type="text"] {
            background: hsl(var(--background));
            border-color: hsl(var(--border));
            color: hsl(var(--foreground));
          }
          .dark .quill-wrapper .ql-tooltip a.ql-action,
          .dark .quill-wrapper .ql-tooltip a.ql-remove {
            color: hsl(var(--primary));
          }
        `}</style>
      </div>
    )
  }
)

QuillEditor.displayName = "QuillEditor"

export default QuillEditor
