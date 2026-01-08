import { Button } from "./Button";


export const SocialButton = ({ children, icon, onClick, className = '' }) => (
    <Button 
        onClick={onClick}
        variant="social" 
        className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 ${className}`}
    >
        {icon}
        {/* Text color is set to be compatible in both light and dark mode */}
        <span className="font-medium">{children}</span>
    </Button>
);