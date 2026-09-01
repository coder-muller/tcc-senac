"use client"

import { useState } from "react"
import {
  BanIcon,
  EyeIcon,
  LogOutIcon,
  MoreHorizontalIcon,
  TrashIcon,
  Undo2Icon,
} from "lucide-react"
import { toast } from "sonner"

import { isPlatformAdmin } from "@/lib/auth/role-can"
import type { AdminUserListItem } from "@/server/admin/admin-schema"
import { Button } from "@/components/ui/button"
import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

type AdminUserRowActionsProps = {
  user: AdminUserListItem
  onBan: (userId: string, onSuccess: () => void) => void
  onUnban: (userId: string, onSuccess: () => void) => void
  onRevokeSessions: (userId: string, onSuccess: () => void) => void
  onImpersonate: (userId: string, onSuccess: () => void) => void
  onDelete: (userId: string, onSuccess: () => void) => void
  isBanning: boolean
  isUnbanning: boolean
  isRevokingSessions: boolean
  isImpersonating: boolean
  isDeleting: boolean
}

export function AdminUserRowActions({
  user,
  onBan,
  onUnban,
  onRevokeSessions,
  onImpersonate,
  onDelete,
  isBanning,
  isUnbanning,
  isRevokingSessions,
  isImpersonating,
  isDeleting,
}: AdminUserRowActionsProps) {
  const [banOpen, setBanOpen] = useState(false)
  const [unbanOpen, setUnbanOpen] = useState(false)
  const [revokeOpen, setRevokeOpen] = useState(false)
  const [impersonateOpen, setImpersonateOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  // better-auth refuses admin-on-admin impersonation, so the option would only
  // ever fail. The row already hides its actions from the viewer the same way.
  const canImpersonate = !isPlatformAdmin(user)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Ações para ${user.name}`}
              className="text-muted-foreground"
            >
              <MoreHorizontalIcon />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            {canImpersonate ? (
              <DropdownMenuItem onClick={() => setImpersonateOpen(true)}>
                <EyeIcon />
                Impersonar
              </DropdownMenuItem>
            ) : null}
            {user.banned ? (
              <DropdownMenuItem onClick={() => setUnbanOpen(true)}>
                <Undo2Icon />
                Desbanir
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onClick={() => setBanOpen(true)}>
                <BanIcon />
                Banir
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => setRevokeOpen(true)}>
              <LogOutIcon />
              Encerrar sessões
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onClick={() => setDeleteOpen(true)}
            >
              <TrashIcon />
              Excluir usuário
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <CustomAlertDialog
        open={impersonateOpen && canImpersonate}
        onOpenChange={setImpersonateOpen}
        title="Impersonar usuário?"
        description={`Você vai navegar como ${user.name}, com o mesmo acesso que ele tem. Tudo o que fizer fica registrado na auditoria da organização. A sessão se encerra sozinha e devolve você ao painel.`}
        confirmLabel="Impersonar"
        pendingLabel="Entrando..."
        confirmVariant="default"
        isPending={isImpersonating}
        onConfirm={() =>
          onImpersonate(user.id, () => {
            toast.success(`Você está vendo o app como ${user.name}`)
            setImpersonateOpen(false)
          })
        }
      />

      <CustomAlertDialog
        open={banOpen}
        onOpenChange={setBanOpen}
        title="Banir usuário?"
        description={`${user.name} não poderá entrar na plataforma até ser desbanido. As sessões ativas serão encerradas.`}
        confirmLabel="Banir"
        pendingLabel="Banindo..."
        isPending={isBanning}
        onConfirm={() =>
          onBan(user.id, () => {
            toast.success(`${user.name} foi banido`)
            setBanOpen(false)
          })
        }
      />

      <CustomAlertDialog
        open={unbanOpen}
        onOpenChange={setUnbanOpen}
        title="Desbanir usuário?"
        description={`${user.name} poderá entrar na plataforma novamente.`}
        confirmLabel="Desbanir"
        pendingLabel="Desbanindo..."
        confirmVariant="default"
        isPending={isUnbanning}
        onConfirm={() =>
          onUnban(user.id, () => {
            toast.success(`${user.name} foi desbanido`)
            setUnbanOpen(false)
          })
        }
      />

      <CustomAlertDialog
        open={revokeOpen}
        onOpenChange={setRevokeOpen}
        title="Encerrar sessões?"
        description={`Todas as sessões de ${user.name} serão encerradas.`}
        confirmLabel="Encerrar sessões"
        pendingLabel="Encerrando..."
        isPending={isRevokingSessions}
        onConfirm={() =>
          onRevokeSessions(user.id, () => {
            toast.success(`Sessões de ${user.name} foram encerradas`)
            setRevokeOpen(false)
          })
        }
      />

      <CustomAlertDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Excluir usuário?"
        description={`${user.name} será removido da plataforma. Organizações das quais é proprietário também serão excluídas. Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir usuário"
        pendingLabel="Excluindo..."
        isPending={isDeleting}
        onConfirm={() =>
          onDelete(user.id, () => {
            toast.success(`${user.name} foi excluído`)
            setDeleteOpen(false)
          })
        }
      />
    </>
  )
}
