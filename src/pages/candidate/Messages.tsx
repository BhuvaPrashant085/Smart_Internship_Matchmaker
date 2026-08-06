import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, StatusBadge } from "@/components/shared";
import { formatDateTime, timeAgo } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import { MessageSquare, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function Messages({ initialApplicationId }: { initialApplicationId?: string | null }) {
  const { user } = useAuth();
  const applications = useQuery(api.applications.myApplications);
  const [selected, setSelected] = useState<string | null>(initialApplicationId ?? null);
  const messages = useQuery(api.messages.listMessages, selected ? { applicationId: selected as any } : "skip");
  const sendMessage = useMutation(api.messages.sendMessage);
  const [draft, setDraft] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialApplicationId) setSelected(initialApplicationId);
  }, [initialApplicationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages?.length]);

  if (!applications) return null;

  const activeThreads = applications.filter((a) => a.lastMessage || a.status !== "applied");

  const send = async () => {
    if (!draft.trim() || !selected) return;
    try {
      await sendMessage({ applicationId: selected as any, body: draft.trim() });
      setDraft("");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not send the message.");
    }
  };

  return (
    <div className="grid overflow-hidden rounded-xl border border-border/70 bg-card lg:grid-cols-[300px_1fr]">
      {/* Thread list */}
      <div className="border-b border-border/70 lg:border-b-0 lg:border-r">
        <div className="border-b border-border/60 px-4 py-3">
          <p className="text-sm font-bold">Threads</p>
          <p className="text-[11px] text-muted-foreground">One thread per application</p>
        </div>
        <div className="max-h-[28rem] overflow-y-auto">
          {activeThreads.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-muted-foreground">
              No conversations yet — message a company after applying.
            </div>
          ) : (
            activeThreads.map((app) => (
              <button
                key={app._id}
                onClick={() => setSelected(app._id)}
                className={cn(
                  "block w-full border-b border-border/40 px-4 py-3 text-left transition-colors hover:bg-muted/40",
                  selected === app._id && "bg-primary/5",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[13px] font-semibold">{app.internship?.companyName}</p>
                  {app.lastMessage && (
                    <span className="shrink-0 text-[10px] text-muted-foreground">{timeAgo(app.lastMessage.createdAt)}</span>
                  )}
                </div>
                <p className="truncate text-xs text-muted-foreground">{app.internship?.title}</p>
                <p className="mt-1 truncate text-xs text-muted-foreground/80">
                  {app.lastMessage ? app.lastMessage.body : "Say hello 👋"}
                </p>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Conversation */}
      <div className="flex min-h-[28rem] flex-col">
        {!selected ? (
          <div className="flex flex-1 items-center justify-center">
            <EmptyState icon={MessageSquare} title="Select a conversation" body="Pick a thread on the left to start chatting with a company." />
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 border-b border-border/60 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">
                  {applications.find((a) => a._id === selected)?.internship?.companyName}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {applications.find((a) => a._id === selected)?.internship?.title}
                </p>
              </div>
              {(() => {
                const app = applications.find((a) => a._id === selected);
                return app ? <StatusBadge status={app.status} /> : null;
              })()}
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {messages === undefined ? (
                <div className="flex justify-center py-10 text-sm text-muted-foreground">Loading…</div>
              ) : messages.length === 0 ? (
                <div className="flex justify-center py-10 text-sm text-muted-foreground">
                  No messages yet — start the conversation.
                </div>
              ) : (
                messages.map((m) => (
                  <div key={m._id} className={cn("flex", m.mine ? "justify-end" : "justify-start")}>
                    <div
                      className={cn(
                        "max-w-[80%] rounded-2xl px-4 py-2.5 text-sm",
                        m.mine
                          ? "rounded-br-md bg-primary text-primary-foreground"
                          : "rounded-bl-md border border-border/70 bg-muted/60",
                      )}
                    >
                      <p className="mb-0.5 text-[10px] font-semibold opacity-70">
                        {m.mine ? "You" : m.senderName} · {formatDateTime(m.createdAt)}
                      </p>
                      <p className="whitespace-pre-wrap leading-relaxed">{m.body}</p>
                    </div>
                  </div>
                ))
              )}
              <div ref={bottomRef} />
            </div>
            <div className="flex items-center gap-2 border-t border-border/60 p-3">
              <Input
                placeholder={`Message as ${user?.name ?? "you"}…`}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void send();
                  }
                }}
              />
              <Button size="icon" onClick={send} disabled={!draft.trim()}>
                <Send className="size-4" />
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
