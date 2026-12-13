"use client";

import { useState, useEffect } from "react";
import NextImage from "next/image";
import type { StaticTemplate } from "@/lib/staticTemplates";

const translations = {
  fr: {
    confirmTitle: "Confirmer le changement",
    confirmMessage:
      "Êtes-vous sûr de vouloir réinitialiser le template ? Cela effacera tous vos paramètres actuels et créera une nouvelle carte.",
    cancel: "Annuler",
    confirm: "Confirmer",
    loading: "Chargement vers Card Creator...",
  },
  en: {
    confirmTitle: "Confirm Change",
    confirmMessage:
      "Are you sure you want to reset the template? This will clear all your current settings and create a new card.",
    cancel: "Cancel",
    confirm: "Confirm",
    loading: "Loading to Card Creator...",
  },
};

type ChatLanguage = "fr" | "en";

type Props = {
  initialTemplates: StaticTemplate[];
};

export default function TemplateGallery({ initialTemplates }: Props) {
  const templates = initialTemplates;
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] =
    useState<StaticTemplate | null>(null);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [language, setLanguage] = useState<ChatLanguage>("fr");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("chatLanguage");
      if (saved === "en" || saved === "fr") {
        setLanguage(saved);
      }

      // Listens for the language-change event dispatched within the same window only
      const handleLanguageChange = (e: CustomEvent<string>) => {
        if (e.detail === "en" || e.detail === "fr") {
          setLanguage(e.detail);
        }
      };

      window.addEventListener(
        "chatLanguageChange",
        handleLanguageChange as EventListener,
      );
      return () => {
        window.removeEventListener(
          "chatLanguageChange",
          handleLanguageChange as EventListener,
        );
      };
    }
  }, []);

  const handleTemplateClick = (template: StaticTemplate) => {
    setSelectedTemplate(template);
    setShowConfirmModal(true);
  };

  const handleConfirm = () => {
    if (!selectedTemplate) return;

    setIsRedirecting(true);

    sessionStorage.setItem("selectedTemplate", selectedTemplate.highResFile);

    // Force a full page reload to ensure the component remounts and reads sessionStorage
    window.location.href = "/";
  };

  const handleCancel = () => {
    setShowConfirmModal(false);
    setSelectedTemplate(null);
  };

  const t = translations[language];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">Template Gallery</h2>
        <div className="text-gray-400 text-sm">
          {templates.length} template{templates.length !== 1 ? "s" : ""}{" "}
          available
        </div>
      </div>

      {templates.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p>No templates available</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
          {templates.map((template) => (
            <div
              key={template.name}
              className="magic-card relative aspect-[2.5/3.5] transition-all duration-300 ease-out cursor-pointer group"
              onClick={() => handleTemplateClick(template)}
            >
              {/* Shimmer glow effect: placed before the image in DOM order */}
              <div className="magic-glow absolute -inset-1 rounded-xl opacity-0 transition-opacity duration-400 pointer-events-none z-0" />

              <div className="relative rounded-xl overflow-hidden shadow-md bg-white z-10">
                <NextImage
                  src={template.lowResUrl}
                  alt={template.name}
                  width={250}
                  height={350}
                  className="w-full h-full aspect-[2.5/3.5] object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    if (!target.src.includes(template.highResUrl)) {
                      target.src = template.highResUrl;
                    }
                  }}
                />
              </div>

              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-b-xl">
                <p className="text-white text-xs text-center font-medium truncate">
                  {template.name}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={handleCancel}
          />

          <div
            className="relative rounded-lg p-6 max-w-sm mx-4 shadow-xl border"
            style={{ backgroundColor: "#3A4154" }}
          >
            {isRedirecting ? (
              <div className="flex flex-col items-center py-4">
                <div className="animate-spin rounded-full h-10 w-10 border-4 border-amber-500 border-t-transparent mb-4"></div>
                <p className="text-gray-300 text-center">{t.loading}</p>
              </div>
            ) : (
              <>
                <h3 className="text-lg font-semibold mb-3 text-white">
                  {t.confirmTitle}
                </h3>
                <p className="text-gray-300 mb-6">{t.confirmMessage}</p>
                <div className="flex gap-3 justify-end">
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="px-4 py-2 text-sm rounded border border-gray-500 text-gray-300 hover:bg-gray-600 hover:text-white transition-colors cursor-pointer"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirm}
                    className="px-4 py-2 text-sm rounded bg-amber-600 text-white hover:bg-amber-700 transition-colors cursor-pointer"
                  >
                    {t.confirm}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
