import { LogOut } from "lucide-react";

interface LogoutConfirmDialogProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function LogoutConfirmDialog({ isOpen, onConfirm, onCancel }: LogoutConfirmDialogProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden border border-gray-100"
        onClick={e => e.stopPropagation()}
      >
        {/* Icon */}
        <div className="flex justify-center pt-8 pb-2">
          <div className="size-14 rounded-2xl bg-red-50 flex items-center justify-center">
            <LogOut className="size-7 text-red-500" />
          </div>
        </div>

        {/* Content */}
        <div className="text-center px-8 pt-4 pb-7">
          <h3 className="text-base font-bold text-gray-900 mb-1">Sign out?</h3>
          <p className="text-sm text-gray-500">
            You'll need to sign in again to access the system.
          </p>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-3 px-6 pb-6">
          <button
            onClick={onCancel}
            className="h-11 rounded-xl text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="h-11 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 transition-colors shadow-sm"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
