import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ApiError } from '../../api/client'
import { Button } from '../../components/Button'
import { FormError } from '../../components/FormError'
import { Segmented } from '../../components/Segmented'
import { TextField } from '../../components/TextField'
import { authApi } from './api'
import { useAuth } from './AuthContext'
import { AuthLayout } from './AuthLayout'
import { GoogleSignIn } from './GoogleSignIn'
import { CLIENT_TYPE_OPTIONS, parseClientType } from './clientTypes'
import { signupSchema, type SignupValues } from './schemas'

const FIELDS = ['name', 'phone', 'email', 'address', 'password'] as const

export function SignupPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { register, handleSubmit, control, watch, setError, formState } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      client_type: parseClientType(params.get('type')),
      name: '',
      phone: '',
      email: '',
      address: '',
      password: '',
      whatsapp_opt_in: false,
    },
  })
  const isRestaurant = watch('client_type') === 'restaurant'

  const signup = useMutation({
    mutationFn: (values: SignupValues) =>
      authApi.signup({ ...values, email: values.email || undefined, address: values.address || undefined }),
    onSuccess: (session) => {
      signIn(session)
      navigate('/', { replace: true })
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) return
      FIELDS.forEach((field) => {
        const messages = error.details[field]
        if (messages?.length) setError(field, { message: messages[0] })
      })
    },
  })

  const { errors } = formState

  return (
    <AuthLayout title="Créer un compte" subtitle="Quelques informations et vous pouvez commander.">
      <form noValidate onSubmit={handleSubmit((values) => signup.mutate(values))} className="flex flex-col gap-7">
        <Controller
          control={control}
          name="client_type"
          render={({ field }) => (
            <Segmented label="Type de compte" options={CLIENT_TYPE_OPTIONS} value={field.value} onChange={field.onChange} />
          )}
        />
        <div className="flex flex-col gap-4">
          <TextField
            label={isRestaurant ? 'Nom du restaurant' : 'Nom et prénom'}
            autoComplete={isRestaurant ? 'organization' : 'name'}
            error={errors.name?.message}
            {...register('name')}
          />
          <TextField
            label="Téléphone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="06 12 34 56 78"
            error={errors.phone?.message}
            {...register('phone')}
          />
          <TextField
            label="E-mail (facultatif)"
            type="email"
            autoComplete="email"
            error={errors.email?.message}
            {...register('email')}
          />
          <TextField
            label={isRestaurant ? 'Adresse de livraison' : 'Adresse (facultatif)'}
            autoComplete="street-address"
            error={errors.address?.message}
            {...register('address')}
          />
          <TextField
            label="Mot de passe"
            type="password"
            autoComplete="new-password"
            placeholder="8 caractères minimum"
            error={errors.password?.message}
            {...register('password')}
          />
          <label className="flex items-start gap-3 text-[15px]">
            <input type="checkbox" className="mt-1 size-5 accent-brand" {...register('whatsapp_opt_in')} />
            <span>Me prévenir sur WhatsApp quand ma commande est validée ou prête</span>
          </label>
        </div>
        <FormError message={signup.error?.message} />
        <p className="text-sm text-muted">
          En créant un compte, vous acceptez les <Link to="/conditions-de-vente">conditions de vente</Link> et la{' '}
          <Link to="/confidentialite">politique de confidentialité</Link>.
        </p>
        <Button type="submit" disabled={signup.isPending}>
          {signup.isPending ? 'Création…' : 'Créer mon compte'}
        </Button>
      </form>
      <GoogleSignIn />
      <p className="text-center text-sm text-muted">
        Déjà un compte ? <Link to="/connexion">Se connecter</Link>
      </p>
    </AuthLayout>
  )
}
