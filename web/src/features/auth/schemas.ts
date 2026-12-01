import { z } from 'zod'

const phone = z
  .string()
  .trim()
  .min(1, 'Entrez votre numéro de téléphone')
  .refine((value) => /^\+?\d{8,15}$/.test(value.replace(/[^\d+]/g, '')), 'Numéro de téléphone invalide')

export const loginSchema = z.object({
  login: phone,
  password: z.string().min(1, 'Entrez votre mot de passe'),
})
export type LoginValues = z.infer<typeof loginSchema>

export const signupSchema = z
  .object({
    client_type: z.enum(['restaurant', 'individual']),
    name: z.string().trim().min(2, 'Entrez votre nom'),
    phone,
    email: z.union([z.literal(''), z.string().trim().email('E-mail invalide')]),
    address: z.string().trim(),
    password: z.string().min(8, 'Au moins 8 caractères'),
    whatsapp_opt_in: z.boolean(),
  })
  .refine((v) => v.client_type !== 'restaurant' || v.address.length > 0, {
    path: ['address'],
    message: 'Adresse de livraison du restaurant requise',
  })
export type SignupValues = z.infer<typeof signupSchema>
