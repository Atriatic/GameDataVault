import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckCircle, XCircle, AlertCircle, Loader2, User, Gamepad2 } from "lucide-react";

interface GamertagValidatorProps {
  value: string;
  onChange: (value: string) => void;
  platform?: string;
  placeholder?: string;
  label?: string;
  required?: boolean;
}

export default function GamertagValidator({ 
  value, 
  onChange, 
  platform = "Xbox",
  placeholder = "MeinGamertag123",
  label = "Gamertag",
  required = false
}: GamertagValidatorProps) {
  const [isValidating, setIsValidating] = useState(false);
  const [validationState, setValidationState] = useState<'idle' | 'valid' | 'invalid' | 'warning'>('idle');
  const [validationMessage, setValidationMessage] = useState("");

  // Platform-specific validation rules
  const getValidationRules = (platformName: string) => {
    switch (platformName.toLowerCase()) {
      case 'xbox':
        return {
          minLength: 3,
          maxLength: 15,
          allowedChars: /^[a-zA-Z0-9\s]+$/,
          forbiddenStart: /^[0-9]/,
          tips: "3-15 Zeichen, Buchstaben und Zahlen, darf nicht mit Zahl beginnen"
        };
      case 'steam':
        return {
          minLength: 3,
          maxLength: 64,
          allowedChars: /^[a-zA-Z0-9_\-\.]+$/,
          forbiddenStart: null,
          tips: "3-64 Zeichen, Buchstaben, Zahlen, _, -, ."
        };
      case 'playstation':
        return {
          minLength: 3,
          maxLength: 16,
          allowedChars: /^[a-zA-Z0-9_\-]+$/,
          forbiddenStart: /^[_\-]/,
          tips: "3-16 Zeichen, Buchstaben, Zahlen, _, -, darf nicht mit _ oder - beginnen"
        };
      default:
        return {
          minLength: 3,
          maxLength: 20,
          allowedChars: /^[a-zA-Z0-9_\-\s]+$/,
          forbiddenStart: null,
          tips: "3-20 Zeichen, Buchstaben und Zahlen"
        };
    }
  };

  const validateGamertag = (inputValue: string) => {
    if (!inputValue && !required) {
      setValidationState('idle');
      setValidationMessage("");
      return;
    }

    if (!inputValue && required) {
      setValidationState('invalid');
      setValidationMessage(`${label} ist erforderlich`);
      return;
    }

    const rules = getValidationRules(platform);
    
    // Length validation
    if (inputValue.length < rules.minLength) {
      setValidationState('invalid');
      setValidationMessage(`Mindestens ${rules.minLength} Zeichen erforderlich`);
      return;
    }

    if (inputValue.length > rules.maxLength) {
      setValidationState('invalid');
      setValidationMessage(`Maximal ${rules.maxLength} Zeichen erlaubt`);
      return;
    }

    // Character validation
    if (!rules.allowedChars.test(inputValue)) {
      setValidationState('invalid');
      setValidationMessage("Enthält ungültige Zeichen");
      return;
    }

    // Starting character validation
    if (rules.forbiddenStart && rules.forbiddenStart.test(inputValue)) {
      setValidationState('invalid');
      setValidationMessage(`Darf nicht mit dieser Art von Zeichen beginnen`);
      return;
    }

    // Common problematic patterns
    if (inputValue.includes('  ')) {
      setValidationState('warning');
      setValidationMessage("Enthält mehrere aufeinanderfolgende Leerzeichen");
      return;
    }

    if (inputValue.trim() !== inputValue) {
      setValidationState('warning');
      setValidationMessage("Beginnt oder endet mit Leerzeichen");
      return;
    }

    // All validations passed
    setValidationState('valid');
    setValidationMessage(`Gültiger ${platform} ${label}`);
  };

  useEffect(() => {
    if (!value) {
      setValidationState('idle');
      setValidationMessage("");
      return;
    }

    setIsValidating(true);
    
    const debounceTimer = setTimeout(() => {
      validateGamertag(value);
      setIsValidating(false);
    }, 500);

    return () => clearTimeout(debounceTimer);
  }, [value, platform, required]);

  const getStatusIcon = () => {
    if (isValidating) {
      return (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-4 h-4 text-blue-400"
        >
          <Loader2 className="w-4 h-4" />
        </motion.div>
      );
    }

    switch (validationState) {
      case 'valid':
        return (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          >
            <CheckCircle className="w-4 h-4 text-green-400" />
          </motion.div>
        );
      case 'invalid':
        return (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          >
            <XCircle className="w-4 h-4 text-red-400" />
          </motion.div>
        );
      case 'warning':
        return (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          >
            <AlertCircle className="w-4 h-4 text-orange-400" />
          </motion.div>
        );
      default:
        return (
          <motion.div
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <User className="w-4 h-4 text-gray-400" />
          </motion.div>
        );
    }
  };

  const getBorderColor = () => {
    switch (validationState) {
      case 'valid':
        return 'border-green-500/50 focus:border-green-500';
      case 'invalid':
        return 'border-red-500/50 focus:border-red-500';
      case 'warning':
        return 'border-orange-500/50 focus:border-orange-500';
      default:
        return 'border-[var(--steam-medium)] focus:border-[var(--steam-blue)]';
    }
  };

  const getMessageColor = () => {
    switch (validationState) {
      case 'valid':
        return 'text-green-400';
      case 'invalid':
        return 'text-red-400';
      case 'warning':
        return 'text-orange-400';
      default:
        return 'text-[var(--steam-light)]';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center space-x-2">
        <Label htmlFor="gamertag-input" className="text-white">
          {label}
        </Label>
        <motion.div
          animate={{ 
            rotate: platform === 'Xbox' ? [0, 10, -10, 0] : 0,
            scale: [1, 1.1, 1]
          }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <Gamepad2 className="w-4 h-4 text-[var(--steam-blue)]" />
        </motion.div>
      </div>
      
      <div className="relative">
        <Input
          id="gamertag-input"
          data-testid="input-gamertag"
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`
            bg-[var(--deep-dark)] text-white pr-10 transition-all duration-300
            ${getBorderColor()}
          `}
        />
        
        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
          {getStatusIcon()}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {(validationMessage || validationState === 'idle') && (
          <motion.div
            key={validationState}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="flex items-start space-x-2 text-xs"
          >
            <motion.div
              animate={{ 
                scale: validationState === 'invalid' ? [1, 1.2, 1] : 1 
              }}
              transition={{ duration: 0.5 }}
            >
              <div className={`${getMessageColor()}`}>
                {validationMessage || `${getValidationRules(platform).tips}`}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Real-time character counter */}
      <div className="flex justify-between items-center text-xs">
        <motion.div
          animate={{ 
            scale: value.length > getValidationRules(platform).maxLength * 0.9 ? [1, 1.1, 1] : 1 
          }}
          transition={{ duration: 0.3 }}
          className={`
            ${value.length > getValidationRules(platform).maxLength * 0.9 
              ? 'text-orange-400' 
              : 'text-[var(--steam-light)]'
            }
          `}
        >
          {value.length}/{getValidationRules(platform).maxLength}
        </motion.div>
        
        {validationState === 'valid' && (
          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-green-400 text-xs"
          >
            ✓ Bereit für {platform}
          </motion.div>
        )}
      </div>
    </div>
  );
}