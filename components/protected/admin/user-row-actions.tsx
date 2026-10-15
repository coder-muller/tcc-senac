"use client"

import { useState } from "react"
import { toast } from "sonner"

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
import { HugeiconsIcon } from "@hugeicons/react"
import {
  CheckmarkBadge01Icon,
  Logout01Icon,
  MoreHorizontalCircle01Icon,
  DeleteIcon,
  RefreshIcon,
  UnavailableIcon,
  Undo02Icon,
} from "@hugeicons/core-free-icons"

type AdminUserRowActionsProps = {
  user: AdminUserListItem
  onBan: (userId: string, onSuccess: () => void) => void
  onUnban: (userId: string, onSuccess: () => void) => void
  onVerify: (userId: string, onSuccess: () => void) => void
  onUnverify: (userId: string, onSuccess: () => void) => void
  onRenewTrial: (userId: string, onSuccess: () => void) => void
  onRevokeSessions: (userId: string, onSuccess: () => void) => void
  onDelete: (userId: string, onSuccess: () => void) => void
  isBanning: boolean
  isUnbanning: boolean
  isVerifying: boolean
  isUnverifying: boolean
  isRenewingTrial: boolean
  isRevokingSessions: boolean
  isDeleting: boolean
}

export function AdminUserRowActions({
  user,
  onBan,
  onUnban,
  onVerify,
  onUnverify,
  onRenewTrial,
  onRevokeSessions,
  onDelete,
  isBanning,
  isUnbanning,
  isVerifying,
  isUnverifying,
  isRenewingTrial,
  isRevokingSessions,
  isDeleting,
}: AdminUserRowActionsProps) {
  const [banOpen, setBanOpen] = useState(false)
  const [unbanOpen, setUnbanOpen] = useState(false)
  const [verifyOpen, setVerifyOpen] = useState(false)
  const [unverifyOpen, setUnverifyOpen] = useState(false)
  const [renewTrialOpen, setRenewTrialOpen] = useState(false)
  const [revokeOpen, setRevokeOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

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
              <HugeiconsIcon
                icon={MoreHorizontalCircle01Icon}
                strokeWidth={2}
              />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            {user.verifiedAt ? (
              <DropdownMenuItem onClick={() => setUnverifyOpen(true)}>
                <HugeiconsIcon icon={Undo02Icon} strokeWidth={2} />
                Remover verificação
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onClick={() => setVerifyOpen(true)}>
                <HugeiconsIcon icon={CheckmarkBadge01Icon} strokeWidth={2} />
                Verificar conta
              </DropdownMenuItem>
            )}
            {user.verifiedAt ? null : (
              <DropdownMenuItem onClick={() => setRenewTrialOpen(true)}>
                <HugeiconsIcon icon={RefreshIcon} strokeWidth={2} />
                Renovar teste
              </DropdownMenuItem>
            )}
            {user.banned ? (
              <DropdownMenuItem onClick={() => setUnbanOpen(true)}>
                <HugeiconsIcon icon={Undo02Icon} strokeWidth={2} />
                Desbanir
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onClick={() => setBanOpen(true)}>
                <HugeiconsIcon icon={UnavailableIcon} strokeWidth={2} />
                Banir
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => setRevokeOpen(true)}>
              <HugeiconsIcon icon={Logout01Icon} strokeWidth={2} />
              Encerrar sessões
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onClick={() => setDeleteOpen(true)}
            >
              <HugeiconsIcon icon={DeleteIcon} strokeWidth={2} />
              Excluir usuário
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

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
        open={verifyOpen}
        onOpenChange={setVerifyOpen}
        title="Verificar conta?"
        description={`${user.name} e as empresas das quais é proprietário passam a funcionar sem limite de tempo, e convites ficam liberados.`}
        confirmLabel="Verificar"
        pendingLabel="Verificando..."
        confirmVariant="default"
        isPending={isVerifying}
        onConfirm={() =>
          onVerify(user.id, () => {
            toast.success(`${user.name} foi verificado`)
            setVerifyOpen(false)
          })
        }
      />

      <CustomAlertDialog
        open={unverifyOpen}
        onOpenChange={setUnverifyOpen}
        title="Remover verificação?"
        description={`As empresas das quais ${user.name} é proprietário ficam bloqueadas até a conta ser verificada de novo. O período de teste não recomeça.`}
        confirmLabel="Remover verificação"
        pendingLabel="Removendo..."
        isPending={isUnverifying}
        onConfirm={() =>
          onUnverify(user.id, () => {
            toast.success(`Verificação de ${user.name} removida`)
            setUnverifyOpen(false)
          })
        }
      />

      <CustomAlertDialog
        open={renewTrialOpen}
        onOpenChange={setRenewTrialOpen}
        title="Renovar teste?"
        description={`${user.name} ganha mais 7 dias a partir de hoje. Se ainda não tiver empresa, os 7 dias começam a contar quando criar uma.`}
        confirmLabel="Renovar teste"
        pendingLabel="Renovando..."
        confirmVariant="default"
        isPending={isRenewingTrial}
        onConfirm={() =>
          onRenewTrial(user.id, () => {
            toast.success(`Teste de ${user.name} renovado`)
            setRenewTrialOpen(false)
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
        description={`${user.name} será removido da plataforma. Empresas das quais é proprietário também serão excluídas. Esta ação não pode ser desfeita.`}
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
