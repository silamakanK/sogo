import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import type { ClientType } from '../../api/types'
import { Button } from '../../components/Button'
import { FormError } from '../../components/FormError'
import { Segmented } from '../../components/Segmented'
import { TextField } from '../../components/TextField'
import { authApi } from './api'
import { useAuth } from './AuthContext'
import { AuthLayout } from './AuthLayout'
import { GoogleSignIn } from './GoogleSignIn'
import { CLIENT_TYPE_OPTIONS } from './clientTypes'
import { ForgotPassword } from './ForgotPassword'
import { loginSchema, type LoginValues } from './schemas'

export function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  // Only pre-selects the account type when the visitor goes on to create an account.
  const [clientType, setClientType] = useState<ClientType>('restaurant')
  const { register, handleSubmit, formState } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) })

  const login = useMutation({
    mutationFn: (values: LoginValues) => authApi.login(values.login, values.password),
    onSuccess: (session) => {
      signIn(session)
      navigate(session.user.role === 'butcher' ? '/boucher' : '/', { replace: true })
    },
  })

  return (
    <AuthLayout title="Bienvenue" subtitle="Commandez vos sacs de viande en quelques secondes.">
      <Segmented label="Type de compte" options={CLIENT_TYPE_OPTIONS} value={clientType} onChange={setClientType} />
      <form noValidate onSubmit={handleSubmit((values) => login.mutate(values))} className="flex flex-col gap-7">
        <div className="flex flex-col gap-4">
          <TextField
            label="Téléphone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="06 12 34 56 78"
            error={formState.errors.login?.message}
            {...register('login')}
          />
          <TextField
            label="Mot de passe"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            error={formState.errors.password?.message}
            {...register('password')}
          />
        </div>
        <ForgotPassword />
        <FormError message={login.error?.message} />
        <Button type="submit" disabled={login.isPending}>
          {login.isPending ? 'Connexion…' : 'Se connecter'}
        </Button>
      </form>
      <GoogleSignIn />
      <p className="text-center text-sm text-muted">
        Pas encore de compte ? <Link to={`/inscription?type=${clientType}`}>Créer un compte</Link>
      </p>
    </AuthLayout>
  )
}
