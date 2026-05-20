import { createClient } from '@supabase/supabase-js';
import * as fs from 'node:fs';
import * as path from 'node:path';

// Load .env file
const envPath = path.join(process.cwd(), '.env');
const envContent = fs.readFileSync(envPath, 'utf-8');
const envVars: Record<string, string> = {};

envContent.split('\n').forEach((line) => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) {
    const key = match[1].trim();
    const value = match[2].trim().replace(/^["']|["']$/g, '');
    envVars[key] = value;
  }
});

const SUPABASE_URL = envVars.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = envVars.VITE_SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_KEY = envVars.SUPABASE_SERVICE_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function createAdminAccount() {
  const username = 'admin';
  const password = 'DrinkQuest2026!@#$';
  const email = `${username}@miaoda.com`;

  console.log('Creating admin account...');

  try {
    // Step 1: Register the account
    const { data: authData, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username,
        },
      },
    });

    if (signUpError) {
      console.error('Sign up error:', signUpError.message);
      return;
    }

    if (!authData.user) {
      console.error('No user data returned');
      return;
    }

    console.log('User created with ID:', authData.user.id);

    // Step 2: Update role to admin using service role key
    const { error: updateError } = await supabaseAdmin
      .from('profiles')
      .update({ role: 'admin' })
      .eq('id', authData.user.id);

    if (updateError) {
      console.error('Update role error:', updateError.message);
      return;
    }

    console.log('✅ Admin account created successfully!');
    console.log('Username:', username);
    console.log('Password:', password);
    console.log('Please save these credentials securely.');
  } catch (error) {
    console.error('Error:', error);
  }
}

createAdminAccount();
