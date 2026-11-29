import { ArrowLeft, ArrowRight, Pencil, Plus, Trash2 } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { useSettings } from "@/app/providers/settingsContext";
import { getTranslations } from "@/i18n/translations";
import type { QuickLink } from "@/types/dashboard";
import { getDisplayHostname, getLinkInitial, normalizeShortcutUrlInput } from "@/utils/url";

export function QuickShortcutsBar() {
  const { settings, quickLinks, addQuickLink, updateQuickLink, removeQuickLink, moveQuickLink } =
    useSettings();
  const t = getTranslations(settings.language);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [titleInput, setTitleInput] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isFormOpen) {
      titleInputRef.current?.focus();
    }
  }, [isFormOpen]);

  const openAddForm = () => {
    setEditingId(null);
    setTitleInput("");
    setUrlInput("");
    setErrorMsg(null);
    setIsFormOpen(true);
  };

  const openEditForm = (link: QuickLink) => {
    setEditingId(link.id);
    setTitleInput(link.title);
    setUrlInput(link.url);
    setErrorMsg(null);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setTitleInput("");
    setUrlInput("");
    setErrorMsg(null);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedTitle = titleInput.trim();
    if (!trimmedTitle) {
      setErrorMsg(t.quickLinks.invalidTitle);
      return;
    }

    const urlCheck = normalizeShortcutUrlInput(urlInput);
    if (!urlCheck.valid) {
      setErrorMsg(t.quickLinks.invalidUrl);
      return;
    }

    if (editingId) {
      updateQuickLink(editingId, trimmedTitle, urlCheck.normalizedUrl);
    } else {
      addQuickLink(trimmedTitle, urlCheck.normalizedUrl);
    }
    closeForm();
  };

  const editingIndex = editingId ? quickLinks.findIndex((item) => item.id === editingId) : -1;

  return (
    <section
      aria-labelledby="quick-links-heading"
      className="mx-auto mb-6 w-full max-w-[860px] text-center"
    >
      <h2 id="quick-links-heading" className="sr-only">
        {t.quickLinks.heading}
      </h2>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {quickLinks.map((link) => (
          <div
            key={link.id}
            className="glass-card group inline-flex items-center rounded-full pr-1.5 pl-1.5 transition-colors hover:border-[var(--primary-border)]"
          >
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              title={`${link.title} (${getDisplayHostname(link.url)})`}
              className="inline-flex items-center gap-2 py-1 pr-1.5 pl-0.5 text-xs font-medium text-[var(--text-main)]"
            >
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[11px] font-semibold text-[var(--primary)]">
                {getLinkInitial(link.title, link.url)}
              </span>
              <span className="max-w-[140px] truncate">{link.title}</span>
            </a>

            <button
              type="button"
              onClick={() => openEditForm(link)}
              aria-label={`${t.quickLinks.edit}: ${link.title}`}
              className="rounded-full p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-main)]"
            >
              <Pencil className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={openAddForm}
          className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[var(--primary-border)] bg-[var(--primary-soft)]/55 px-3.5 py-1.5 text-xs font-medium text-[var(--text-main)] transition-colors hover:bg-[var(--primary-soft)]"
        >
          <Plus className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
          <span>{t.quickLinks.addLink}</span>
        </button>
      </div>

      {isFormOpen ? (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="glass-surface-elevated mx-auto mt-3 max-w-md space-y-3 rounded-2xl p-4 text-left"
        >
          <div>
            <input
              ref={titleInputRef}
              type="text"
              value={titleInput}
              onChange={(e) => {
                setTitleInput(e.target.value);
                setErrorMsg(null);
              }}
              placeholder={t.quickLinks.titlePlaceholder}
              aria-label={t.quickLinks.titlePlaceholder}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)]/70 px-3 py-2 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          <div>
            <input
              type="url"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                setErrorMsg(null);
              }}
              placeholder={t.quickLinks.urlPlaceholder}
              aria-label={t.quickLinks.urlPlaceholder}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)]/70 px-3 py-2 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          {errorMsg ? (
            <p role="alert" className="text-xs text-[var(--error)]">
              {errorMsg}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="rounded-lg bg-[var(--primary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--primary-hover)]"
              >
                {t.quickLinks.save}
              </button>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-main)]"
              >
                {t.quickLinks.cancel}
              </button>
            </div>

            {editingId ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveQuickLink(editingId, "up")}
                  disabled={editingIndex <= 0}
                  aria-label={t.quickLinks.moveUp}
                  className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-main)] disabled:opacity-35"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => moveQuickLink(editingId, "down")}
                  disabled={editingIndex === -1 || editingIndex >= quickLinks.length - 1}
                  aria-label={t.quickLinks.moveDown}
                  className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-main)] disabled:opacity-35"
                >
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    removeQuickLink(editingId);
                    closeForm();
                  }}
                  aria-label={t.quickLinks.remove}
                  className="rounded-lg border border-[var(--error)]/40 bg-[var(--error-soft)] p-1.5 text-[var(--error)] hover:opacity-90"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
        </form>
      ) : null}
    </section>
  );
}
