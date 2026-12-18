import React, {useState} from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {useAuth} from '../../context/AuthContext';
import {createProfile} from '../../services/ProfileService';
import colors from '../../constants/colors';

const COPY = {
  es: {
    title: 'Completa tu perfil',
    subtitle: 'Antes de continuar, cuéntanos cómo te llamas.',
    nombreLabel: 'Nombre',
    submit: 'Continuar',
    error: 'No pudimos guardar tu perfil. Intenta de nuevo.',
  },
  en: {
    title: 'Complete your profile',
    subtitle: 'Before continuing, tell us your name.',
    nombreLabel: 'Name',
    submit: 'Continue',
    error: "We couldn't save your profile. Please try again.",
  },
};

type Props = {
  onCreated: () => void;
};

const CreateProfileModal = ({onCreated}: Props) => {
  const {user, lang} = useAuth();
  const t = COPY[lang];
  const [nombre, setNombre] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(false);

  const canSubmit = nombre.trim().length > 0;

  const handleSubmit = async () => {
    if (!user || !canSubmit || isSubmitting) {
      return;
    }
    setIsSubmitting(true);
    setError(false);
    try {
      await createProfile(user.id, {
        fullName: nombre.trim(),
        email: user.email,
      });
      onCreated();
    } catch (err) {
      console.log('Error creating profile:', err);
      setError(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen">
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Text style={styles.title}>{t.title}</Text>
        <Text style={styles.subtitle}>{t.subtitle}</Text>

        <View style={styles.form}>
          <Text style={styles.label}>{t.nombreLabel}</Text>
          <TextInput
            style={styles.input}
            value={nombre}
            onChangeText={setNombre}
            placeholder={t.nombreLabel}
            placeholderTextColor={colors.grey.secondary}
            autoCapitalize="words"
          />
        </View>

        {error ? <Text style={styles.errorText}>{t.error}</Text> : null}

        <Pressable
          style={({pressed}) => [
            styles.submitButton,
            (!canSubmit || isSubmitting) && styles.submitButtonDisabled,
            pressed && canSubmit && styles.submitButtonPressed,
          ]}
          disabled={!canSubmit || isSubmitting}
          onPress={handleSubmit}>
          <Text style={styles.submitText}>{t.submit}</Text>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.brand.background,
    paddingTop: 80,
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.white.primary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 32,
  },
  form: {
    gap: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.white.primary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.3)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.white.primary,
  },
  errorText: {
    color: '#FF3B30',
    marginTop: 16,
    fontSize: 14,
  },
  submitButton: {
    marginTop: 32,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonPressed: {
    opacity: 0.85,
  },
  submitText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.brand.background,
  },
});

export default CreateProfileModal;
