"use client"

import "quill/dist/quill.snow.css"

interface QuillContentViewerProps {
  content: string
}

export default function QuillContentViewer({ content }: QuillContentViewerProps) {
  return (
    <div className="quill-viewer">
      <div className="ql-container ql-snow !border-0 !font-sans">
        <div 
          className="ql-editor !p-0 !min-h-0 !overflow-visible"
          dangerouslySetInnerHTML={{ __html: content }} 
        />
      </div>
      <style jsx global>{`
        /* Overrides to make Quill content render nicely in reading mode */
        .quill-viewer .ql-container {
          font-family: inherit;
          font-size: inherit;
        }
        .quill-viewer .ql-editor {
          font-family: inherit;
          line-height: 1.75; /* prose-like line height */
        }
        
        /* Heading adjustments to match site theme */
        .quill-viewer .ql-editor h1 {
          font-size: 2.25em;
          font-weight: 700;
          margin-bottom: 0.8em;
          line-height: 1.1;
          color: hsl(var(--foreground));
        }
        .quill-viewer .ql-editor h2 {
          font-size: 1.5em;
          font-weight: 600;
          margin-top: 2em;
          margin-bottom: 1em;
          line-height: 1.3;
          color: hsl(var(--foreground));
        }
        .quill-viewer .ql-editor h3 {
          font-size: 1.25em;
          font-weight: 600;
          margin-top: 1.5em;
          margin-bottom: 0.6em;
          color: hsl(var(--foreground));
        }
        
        /* Paragraph spacing */
        .quill-viewer .ql-editor p {
          margin-bottom: 1.25em;
        }
        
        /* Code blocks */
        .dark .quill-viewer .ql-snow .ql-editor pre.ql-syntax,
        .quill-viewer .ql-snow .ql-editor pre.ql-syntax {
          background-color: hsl(var(--muted));
          color: hsl(var(--foreground));
          border: 1px solid hsl(var(--border));
          border-radius: var(--radius);
          padding: 1rem;
          font-family: var(--font-mono);
        }
        
        /* Simple code block without syntax highlight (ql-code-block class) */
        .quill-viewer .ql-code-block-container {
           background-color: hsl(var(--muted));
           border: 1px solid hsl(var(--border));
           border-radius: var(--radius);
           padding: 0.5rem 1rem;
           margin-bottom: 1.25em;
        }
        .quill-viewer .ql-code-block {
           font-family: var(--font-mono);
           font-size: 0.9em;
           color: hsl(var(--foreground));
        }
        
        /* Blockquotes */
        .quill-viewer .ql-editor blockquote {
          border-left-color: hsl(var(--primary));
          color: hsl(var(--muted-foreground));
          font-style: italic;
          padding-left: 1rem;
        }

        /* Images */
        .quill-viewer .ql-editor img {
           max-width: 100%;
           height: auto;
           border-radius: var(--radius);
           margin: 1.5rem auto;
           display: block;
        }
        
        /* Videos */
        .quill-viewer .ql-video {
           width: 100%;
           aspect-ratio: 16/9;
           border-radius: var(--radius);
           margin: 1.5rem 0;
        }
        
        /* Colors for lists */
        .quill-viewer .ql-editor li {
           color: hsl(var(--muted-foreground));
        }
        .quill-viewer .ql-editor li::before {
           color: hsl(var(--primary));
        }
      `}</style>
    </div>
  )
}
