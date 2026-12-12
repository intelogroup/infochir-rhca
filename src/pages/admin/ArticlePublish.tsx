import * as React from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AIIssueUploader } from "@/components/admin/AIIssueUploader";

const ArticlePublish = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Publier un PDF avec l'IA"
        description="Un numéro complet (IGM, RHCA, ADC) : glissez le PDF, l'IA remplit les champs, vous vérifiez et publiez."
        backLink="/admin/articles"
      />
      <AIIssueUploader
        onPublished={() => {
          queryClient.invalidateQueries({ queryKey: ["admin-articles"] });
          navigate("/admin/articles");
        }}
      />
    </div>
  );
};

export default ArticlePublish;
