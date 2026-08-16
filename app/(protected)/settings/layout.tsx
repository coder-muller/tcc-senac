import { SettingsSectionNav } from "@/components/protected/settings/settings-section-nav"

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <SettingsSectionNav />
      {children}
    </div>
  )
}
