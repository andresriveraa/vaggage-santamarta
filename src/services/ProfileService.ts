import {supabase} from './supabaseClient';

export interface CreateProfileInput {
  fullName: string;
  email?: string | null;
}

export const createProfile = async (
  userId: string,
  input: CreateProfileInput,
): Promise<void> => {
  const {error} = await supabase.from('profiles').insert({
    id: userId,
    full_name: input.fullName,
    email: input.email ?? null,
  });

  if (error) {
    throw error;
  }
};
