export const AuthCard = ({ title, subtitle, children, footer }) => (
    <div className="flex min-h-screen w-full items-center justify-center bg-gray-50 dark:bg-[#050612] p-4">
        <div className="rounded-2xl bg-white dark:bg-[#18181b] shadow-xl dark:shadow-black/50 flex w-full max-w-sm flex-col gap-6 p-8">
            <div className="flex flex-col gap-1 text-center">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{title}</h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>
            </div>

            {children}
            
            {/* The OR divider and social buttons section goes here, or in the children prop */}
            
            {footer && (
                <p className="text-sm text-center text-gray-600 dark:text-gray-300">
                    {footer}
                </p>
            )}
        </div>
    </div>
);