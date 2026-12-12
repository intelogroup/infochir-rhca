import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { EmptyState } from "@/components/admin/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Edit, Plus, Search, Trash2, Sparkles, FileText } from "lucide-react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface ArticleItem {
  id: string;
  title: string;
  abstract: string;
  source: string;
  status: string;
  created_at: string;
  authors: string[];
  category: string;
  tags: string[];
  publication_date: string;
}

const ArticleList = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSource, setSelectedSource] = useState<string>("all");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [articleToDelete, setArticleToDelete] = useState<ArticleItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  // Render cap: with 140+ articles even compact rows make a wall — page in.
  const PAGE_SIZE = 40;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchTerm, selectedSource]);

  const { data: articles, isLoading, error } = useQuery({
    queryKey: ['admin-articles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('articles')
        .select('id, title, abstract, source, status, created_at, authors, category, tags, publication_date')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as ArticleItem[];
    }
  });

  const filteredArticles = articles?.filter(article => {
    const matchesSearch =
      article.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      article.abstract.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (article.authors || []).some(author =>
        author.toLowerCase().includes(searchTerm.toLowerCase())
      );

    const matchesSource = selectedSource === "all" || article.source === selectedSource;

    return matchesSearch && matchesSource;
  }) || [];

  const handleEdit = (articleId: string) => {
    navigate(`/admin/articles/edit/${articleId}`);
  };

  const handleCreate = () => {
    navigate("/admin/articles/new");
  };

  const handleDeleteClick = (article: ArticleItem) => {
    setArticleToDelete(article);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!articleToDelete) return;

    setIsDeleting(true);
    try {
      const { data, error } = await supabase
        .from('articles')
        .delete()
        .eq('id', articleToDelete.id)
        .select('id');

      if (error) throw error;
      if (!data?.length) throw new Error('Aucune ligne supprimée (droits insuffisants)');

      toast.success("Article supprimé avec succès");
      queryClient.invalidateQueries({ queryKey: ['admin-articles'] });
    } catch (error) {
      console.error('Error deleting article:', error);
      toast.error("Erreur lors de la suppression de l'article");
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
      setArticleToDelete(null);
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'published':
        return 'default';
      case 'draft':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  const hasFilters = searchTerm !== "" || selectedSource !== "all";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Articles"
        description="Publier un numéro ou gérer les articles existants"
      />

      {/* Primary actions */}
      <div className="grid gap-4 md:grid-cols-2">
        <button
          type="button"
          onClick={() => navigate("/admin/articles/publish")}
          className="flex items-start gap-4 rounded-lg border-2 border-primary bg-primary/5 p-5 text-left transition hover:bg-primary/10"
        >
          <Sparkles className="mt-1 h-6 w-6 shrink-0 text-primary" />
          <span>
            <span className="block text-base font-semibold">Publier un PDF avec l'IA</span>
            <span className="block text-sm text-muted-foreground">
              Un numéro complet (IGM, RHCA, ADC) : glissez le PDF, l'IA remplit les champs, vous vérifiez et publiez.
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={handleCreate}
          className="flex items-start gap-4 rounded-lg border-2 p-5 text-left transition hover:bg-muted"
        >
          <Plus className="mt-1 h-6 w-6 shrink-0" />
          <span>
            <span className="block text-base font-semibold">Ajouter manuellement</span>
            <span className="block text-sm text-muted-foreground">
              Un seul article : remplissez le formulaire vous-même.
            </span>
          </span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Rechercher un article..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 w-full sm:w-80"
          />
        </div>

        <select
          value={selectedSource}
          onChange={(e) => setSelectedSource(e.target.value)}
          className="px-3 py-2 border border-input rounded-md bg-background text-sm"
        >
          <option value="all">Toutes les sources</option>
          <option value="RHCA">RHCA</option>
          <option value="IGM">IGM</option>
          <option value="ADC">ADC</option>
          <option value="INDEX">INDEX</option>
        </select>
      </div>

      {/* Articles — compact rows */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner variant="default" size="lg" text="Chargement des articles..." />
        </div>
      ) : error ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-destructive">Erreur lors du chargement des articles</p>
          </CardContent>
        </Card>
      ) : filteredArticles.length === 0 ? (
        <Card>
          <CardContent>
            {hasFilters ? (
              <EmptyState
                icon={Search}
                message="Aucun article trouvé avec ces critères"
                actionLabel="Réinitialiser les filtres"
                onAction={() => {
                  setSearchTerm("");
                  setSelectedSource("all");
                }}
              />
            ) : (
              <EmptyState
                icon={FileText}
                message="Aucun article pour le moment"
                actionLabel="Publier un PDF avec l'IA"
                actionHref="/admin/articles/publish"
              />
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <ul className="divide-y divide-border">
            {filteredArticles.slice(0, visibleCount).map((article) => (
              <li
                key={article.id}
                className="flex items-center gap-3 px-4 py-3 transition hover:bg-muted/50"
              >
                <Badge
                  variant={getStatusBadgeVariant(article.status)}
                  className="shrink-0"
                >
                  {article.status}
                </Badge>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{article.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {(article.authors || []).join(", ") || "Aucun auteur"}
                    {article.category ? ` · ${article.category}` : ""}
                  </p>
                </div>
                <Badge variant="outline" className="hidden shrink-0 text-xs sm:inline-flex">
                  {article.source}
                </Badge>
                <span className="hidden shrink-0 text-xs text-muted-foreground md:block">
                  {new Date(article.publication_date || article.created_at).toLocaleDateString()}
                </span>
                <div className="flex shrink-0 gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(article.id)}
                    aria-label="Modifier"
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteClick(article)}
                    className="text-destructive hover:text-destructive"
                    aria-label="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          {filteredArticles.length > visibleCount && (
            <div className="flex items-center justify-between border-t border-border px-4 py-3">
              <span className="text-xs text-muted-foreground">
                {visibleCount} sur {filteredArticles.length} articles
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
              >
                Afficher plus
              </Button>
            </div>
          )}
        </Card>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer l'article "{articleToDelete?.title}"?
              Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Suppression..." : "Supprimer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ArticleList;
