import { Settings, Construction } from 'lucide-react'

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Settings className="w-8 h-8 text-primary" />
            Settings
          </h1>
          <p className="text-gray-600 mt-2">Manage your account and application settings</p>
        </div>
      </div>

      {/* Under Development Message */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        <div className="flex flex-col items-center justify-center py-16 px-6">
          <div className="bg-yellow-100 rounded-full p-4 mb-6">
            <Construction className="w-12 h-12 text-yellow-600" />
          </div>
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">
            Under Development
          </h2>
          <p className="text-gray-600 text-center max-w-md">
            This page is currently under development. We're working hard to bring you comprehensive settings and configuration options.
          </p>
          <p className="text-sm text-gray-500 mt-4">
            Check back soon for updates!
          </p>
        </div>
      </div>
    </div>
  )
}
