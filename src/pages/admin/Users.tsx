
import * as React from "react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { EmptyState } from "@/components/admin/EmptyState";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { 
  Users as UsersIcon, 
  Shield, 
  Mail
} from "lucide-react";
import { toast } from "sonner";
import { assignAdminRole } from "@/lib/admin-utils";
import { AdhesionFilings } from "@/components/admin/AdhesionFilings";
import { SensitiveAdminGuard } from "@/components/admin/security/SensitiveAdminGuard";
import { useAdminSecurity } from "@/components/admin/security/AdminSecurityProvider";

const useUserRoles = () =>
  useQuery({
    queryKey: ['admin-user-roles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_roles')
        .select('id, user_id, role, created_at')
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data;
    },
  });

const UsersList = () => {
  const { data: users = [] } = useUserRoles();
  return (
  <Card>
    <CardHeader>
      <CardTitle>Utilisateurs</CardTitle>
      <CardDescription>Gérer les utilisateurs et leurs rôles</CardDescription>
    </CardHeader>
    <CardContent>
      {users.length === 0 ? (
        <EmptyState icon={UsersIcon} message="Aucun utilisateur pour le moment" />
      ) : (
        <ul className="divide-y divide-border">
          {users.map((user) => (
            <li key={user.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
              <div className="flex items-center gap-3">
                <UsersIcon className="h-4 w-4" />
                <div>
                  <p className="font-medium font-mono text-sm">{user.user_id}</p>
                  <div className="flex gap-2 mt-1">
                    <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                      {user.role}
                    </Badge>
                    <Badge variant="outline">
                      {user.created_at?.slice(0, 10)}
                    </Badge>
                  </div>
                </div>
              </div>
              <Button variant="ghost" size="sm">
                <Mail className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </CardContent>
  </Card>
  );
};

const AdminRoleAssignment = () => {
  const [adminEmail, setAdminEmail] = useState("");
  const [isAssigning, setIsAssigning] = useState(false);
  const { confirmAction } = useAdminSecurity();

  const handleAssignAdminRole = async () => {
    if (!adminEmail) {
      toast.error("Veuillez saisir une adresse email");
      return;
    }

    try {
      await confirmAction({
        title: "Attribuer rôle administrateur",
        description: `Vous êtes sur le point d'attribuer les droits d'administrateur à ${adminEmail}. Cette action est irréversible et donne un accès complet au système.`,
        confirmText: "Attribuer le rôle",
        requirePassword: true,
        variant: 'destructive',
        eventType: 'admin_role_assignment_attempt',
        eventData: { target_email: adminEmail }
      });

      setIsAssigning(true);
      const success = await assignAdminRole(adminEmail);
      if (success) {
        toast.success(`Rôle administrateur attribué à ${adminEmail}`);
        setAdminEmail("");
      } else {
        toast.error("Erreur lors de l'attribution du rôle");
      }
    } catch (error) {
      console.error("Erreur:", error);
      if (error instanceof Error && error.message !== 'Mot de passe incorrect') {
        toast.error("Erreur lors de l'attribution du rôle");
      }
    } finally {
      setIsAssigning(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Attribuer un rôle administrateur
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="adminEmail">Email de l'utilisateur</Label>
          <Input
            id="adminEmail"
            type="email"
            value={adminEmail}
            onChange={(e) => setAdminEmail(e.target.value)}
            placeholder="user@exemple.com"
          />
        </div>
        <Button 
          onClick={handleAssignAdminRole} 
          disabled={isAssigning}
          className="w-full"
        >
          {isAssigning ? "Attribution en cours..." : "Attribuer le rôle admin"}
        </Button>
      </CardContent>
    </Card>
  );
};

const Users = () => {
  const { data: roles = [] } = useUserRoles();
  const adminCount = roles.filter((r) => r.role === 'admin').length;
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Membres"
        description="Gérez les utilisateurs et leurs rôles"
      />

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-2xl">{roles.length}</CardTitle>
            <CardDescription>Rôles attribués</CardDescription>
          </CardHeader>
          <CardContent>
            <Badge variant="default">Actifs</Badge>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-2xl">{adminCount}</CardTitle>
            <CardDescription>Administrateurs</CardDescription>
          </CardHeader>
          <CardContent>
            <Badge variant="secondary">Actif</Badge>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-2xl">{roles.length - adminCount}</CardTitle>
            <CardDescription>Autres rôles</CardDescription>
          </CardHeader>
          <CardContent>
            <Badge variant="outline">Actifs</Badge>
          </CardContent>
        </Card>
      </div>

      <AdhesionFilings />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <UsersList />
        <SensitiveAdminGuard
          title="Attribution de rôles administrateur"
          description="Cette section permet d'attribuer des droits d'administrateur. Accès restreint avec confirmation requise."
          requirePassword={true}
          level="critical"
          confirmText="Débloquer la gestion des rôles"
        >
          <AdminRoleAssignment />
        </SensitiveAdminGuard>
      </div>
    </div>
  );
};

export default Users;
