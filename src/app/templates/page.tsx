import { listStaticTemplates } from "@/lib/staticTemplates";
import TemplateGallery from "./_components/TemplateGallery";

export default function TemplatesPage() {
  const templates = listStaticTemplates();

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        <TemplateGallery initialTemplates={templates} />
      </div>
    </div>
  );
}
