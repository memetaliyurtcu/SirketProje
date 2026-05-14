export interface ContactFormData {
  name: string
  email: string
  message: string
  honeypot?: string
}

export interface ValidationResult {
  valid: boolean
  errors: Record<string, string>
}

export function validateContactForm(data: ContactFormData): ValidationResult {
  const errors: Record<string, string> = {}

  // Check honeypot (should be empty)
  if (data.honeypot && data.honeypot.length > 0) {
    errors.honeypot = "Bot detected"
  }

  // Validate name
  if (!data.name || data.name.trim().length < 2) {
    errors.name = "Name must be at least 2 characters"
  } else if (data.name.length > 100) {
    errors.name = "Name must be less than 100 characters"
  }

  // Validate email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!data.email || !emailRegex.test(data.email)) {
    errors.email = "Please enter a valid email address"
  } else if (data.email.length > 254) {
    errors.email = "Email must be less than 254 characters"
  }

  // Validate message
  if (!data.message || data.message.trim().length < 10) {
    errors.message = "Message must be at least 10 characters"
  } else if (data.message.length > 5000) {
    errors.message = "Message must be less than 5000 characters"
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}
