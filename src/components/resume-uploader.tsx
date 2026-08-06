import { api } from "@/convex/_generated/api";
import { extractSkills } from "@/convex/matching";
import { extractPdfText } from "@/lib/resume-parser";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Check, FileText, RefreshCw, UploadCloud, X } from "lucide-react";
import { toast } from "sonner";
import { useMutation } from "convex/react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Stage = "idle" | "parsing" | "confirm" | "saving" | "error";

export function ResumeUploader({
  existingFileName,
  onSaved,
  compact = false,
}: {
  existingFileName?: string | null;
  onSaved?: (info: { extractedSkills: string[]; profileComplete: number }) => void;
  compact?: boolean;
}) {
  const generateUploadUrl = useMutation(api.profiles.generateUploadUrl);
  const saveResume = useMutation(api.profiles.saveResume);
  const inputRef = useRef<HTMLInputElement>(null);

  const [stage, setStage] = useState<Stage>("idle");
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [resumeText, setResumeText] = useState("");
  const [extracted, setExtracted] = useState<string[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setStage("error");
      setError("Please upload a PDF file.");
      return;
    }
    setStage("parsing");
    setError(null);
    setFileName(file.name);
    try {
      const text = await extractPdfText(file);
      if (!text.trim()) {
        setStage("error");
        setError("Could not read any text from this PDF. It may be a scanned image — paste your resume text instead.");
        return;
      }
      const skills = extractSkills(text);
      setResumeText(text);
      setExtracted(skills);
      setSelected(new Set(skills));
      setStage("confirm");
    } catch {
      setStage("error");
      setError("We couldn't parse this PDF. Paste your resume text below instead.");
    }
  };

  const upload = async () => {
    if (!resumeText.trim()) {
      setStage("error");
      setError("Resume text is empty.");
      return;
    }
    setStage("saving");
    setUploading(true);
    try {
      const url = await generateUploadUrl();
      const blob = new Blob([resumeText], { type: "text/plain" });
      const uploadRes = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: blob,
      });
      if (!uploadRes.ok) throw new Error("Upload failed");
      const { storageId } = (await uploadRes.json()) as { storageId: string };
      const result = await saveResume({
        storageId: storageId as any,
        fileName: fileName ?? "resume.txt",
        resumeText,
        extractedSkills: [...selected],
      });
      toast.success(`Resume saved with ${selected.size} confirmed skills.`);
      onSaved?.({ extractedSkills: [...selected], profileComplete: result.profileComplete });
      setStage("idle");
      setExtracted([]);
      setSelected(new Set());
      setResumeText("");
    } catch (e) {
      console.error(e);
      setStage("error");
      setError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  if (stage === "parsing") {
    return (
      <div className="flex items-center justify-center gap-3 rounded-xl border border-border bg-card px-6 py-10">
        <Spinner className="size-5 text-primary" />
        <p className="text-sm text-muted-foreground">
          Parsing resume and extracting skills…
        </p>
      </div>
    );
  }

  if (stage === "confirm") {
    return (
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <FileText className="size-4 shrink-0 text-primary" />
            <p className="truncate text-sm font-medium">{fileName}</p>
          </div>
          <Button variant="ghost" size="sm" className="h-7 gap-1.5 text-xs" onClick={() => setStage("idle")}>
            <RefreshCw className="size-3.5" />
            Replace
          </Button>
        </div>
        <p className="mt-3 text-[13px] text-muted-foreground">
          The AI engine found{" "}
          <span className="font-semibold text-foreground">{extracted.length} skills</span> in
          your resume. Uncheck anything that isn't accurate — they'll be used for matching.
        </p>
        <div className="mt-3 flex max-h-44 flex-wrap gap-1.5 overflow-y-auto">
          {extracted.map((s) => {
            const on = selected.has(s);
            return (
              <button
                key={s}
                onClick={() =>
                  setSelected((prev) => {
                    const next = new Set(prev);
                    if (next.has(s)) next.delete(s);
                    else next.add(s);
                    return next;
                  })
                }
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                  on
                    ? "border-primary/30 bg-primary/10 text-primary"
                    : "border-border bg-muted/50 text-muted-foreground line-through",
                )}
              >
                {on ? <Check className="size-3" /> : <X className="size-3" />}
                {s}
              </button>
            );
          })}
        </div>
        {selected.size === 0 && (
          <p className="mt-2 text-xs text-amber-600">
            No skills selected — your profile will only match on manually added skills.
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={upload} disabled={uploading}>
            {uploading && <Spinner className="mr-2 size-4" />}
            Save resume & skills
          </Button>
          <Button variant="outline" onClick={() => setStage("idle")}>
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  if (stage === "error") {
    return (
      <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-5">
        <p className="text-sm font-medium text-destructive">{error}</p>
        <textarea
          className="mt-3 min-h-28 w-full rounded-lg border border-border bg-card p-3 text-sm outline-none focus:border-primary"
          placeholder="Paste your resume text here (education, skills, experience)…"
          onChange={(e) => {
            const text = e.target.value;
            setResumeText(text);
            const skills = extractSkills(text);
            setExtracted(skills);
            setSelected(new Set(skills));
          }}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            size="sm"
            disabled={!resumeText.trim()}
            onClick={() => {
              setFileName("pasted-resume.txt");
              setStage("confirm");
            }}
          >
            Extract skills from text
          </Button>
          <Button size="sm" variant="outline" onClick={() => setStage("idle")}>
            Try another file
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) void handleFile(file);
      }}
      onClick={() => inputRef.current?.click()}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors",
        dragOver ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/50",
        compact && "py-6",
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
          e.target.value = "";
        }}
      />
      <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <UploadCloud className="size-5.5" />
      </div>
      <p className="mt-3 text-sm font-semibold">Drop your resume (PDF) here</p>
      <p className="mt-1 text-xs text-muted-foreground">
        or click to browse · parsed locally in your browser · {existingFileName ? "current: " + existingFileName : "no resume yet"}
      </p>
    </div>
  );
}
