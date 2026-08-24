import { useState } from 'react';
import { FiUser, FiSave, FiLock } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import Card from '../../components/ui/Card.jsx';
import Input from '../../components/ui/Input.jsx';
import Button from '../../components/ui/Button.jsx';

const EMPTY_PASSWORD_FORM = { currentPassword: '', newPassword: '', confirmNewPassword: '' };

export default function Perfil() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    avatar: user?.avatar || '',
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState(EMPTY_PASSWORD_FORM);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);

  function validateProfile() {
    const errors = {};
    if (!profileForm.name.trim()) errors.name = 'Informe seu nome.';
    if (!profileForm.email.trim()) errors.email = 'Informe seu e-mail.';
    setProfileErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleProfileSubmit(e) {
    e.preventDefault();
    if (!validateProfile()) return;

    setSavingProfile(true);
    try {
      await updateProfile({
        name: profileForm.name,
        email: profileForm.email,
        avatar: profileForm.avatar || null,
      });
      showToast('Perfil atualizado com sucesso!', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Não foi possível atualizar o perfil.', 'error');
    } finally {
      setSavingProfile(false);
    }
  }

  function validatePassword() {
    const errors = {};
    if (!passwordForm.currentPassword) errors.currentPassword = 'Informe sua senha atual.';
    if (!passwordForm.newPassword || passwordForm.newPassword.length < 6) {
      errors.newPassword = 'A nova senha deve ter ao menos 6 caracteres.';
    }
    if (passwordForm.newPassword !== passwordForm.confirmNewPassword) {
      errors.confirmNewPassword = 'As senhas não coincidem.';
    }
    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    if (!validatePassword()) return;

    setSavingPassword(true);
    try {
      await updateProfile({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      showToast('Senha alterada com sucesso!', 'success');
      setPasswordForm(EMPTY_PASSWORD_FORM);
      setPasswordErrors({});
    } catch (err) {
      showToast(err.response?.data?.message || 'Não foi possível alterar a senha.', 'error');
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="eyebrow">Painel administrativo</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-slate-800 dark:text-white">
          Meu Perfil
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Dados do perfil */}
        <Card>
          <div className="mb-5 flex items-center gap-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-500/10 text-primary-600 dark:text-primary-300">
              {profileForm.avatar ? (
                <img src={profileForm.avatar} alt={profileForm.name} className="h-full w-full object-cover" />
              ) : (
                <FiUser size={26} />
              )}
            </span>
            <div>
              <h2 className="font-display text-base font-semibold text-slate-800 dark:text-white">
                Dados do perfil
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Nome, e-mail e foto de exibição.</p>
            </div>
          </div>

          <form onSubmit={handleProfileSubmit} className="flex flex-col gap-4">
            <Input
              label="Nome"
              value={profileForm.name}
              onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))}
              error={profileErrors.name}
            />
            <Input
              label="E-mail"
              type="email"
              value={profileForm.email}
              onChange={(e) => setProfileForm((f) => ({ ...f, email: e.target.value }))}
              error={profileErrors.email}
            />
            <Input
              label="URL da foto (opcional)"
              placeholder="https://..."
              value={profileForm.avatar}
              onChange={(e) => setProfileForm((f) => ({ ...f, avatar: e.target.value }))}
            />
            <Button type="submit" icon={FiSave} loading={savingProfile} className="self-start">
              Salvar alterações
            </Button>
          </form>
        </Card>

        {/* Alteração de senha */}
        <Card>
          <div className="mb-5 flex items-center gap-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-accent-400/10 text-accent-600 dark:text-accent-300">
              <FiLock size={22} />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold text-slate-800 dark:text-white">
                Alterar senha
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Por segurança, confirme sua senha atual.
              </p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-4">
            <Input
              label="Senha atual"
              type="password"
              value={passwordForm.currentPassword}
              onChange={(e) => setPasswordForm((f) => ({ ...f, currentPassword: e.target.value }))}
              error={passwordErrors.currentPassword}
            />
            <Input
              label="Nova senha"
              type="password"
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm((f) => ({ ...f, newPassword: e.target.value }))}
              error={passwordErrors.newPassword}
            />
            <Input
              label="Confirmar nova senha"
              type="password"
              value={passwordForm.confirmNewPassword}
              onChange={(e) => setPasswordForm((f) => ({ ...f, confirmNewPassword: e.target.value }))}
              error={passwordErrors.confirmNewPassword}
            />
            <Button type="submit" icon={FiLock} loading={savingPassword} className="self-start">
              Alterar senha
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
