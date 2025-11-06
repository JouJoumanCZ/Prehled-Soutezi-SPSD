import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Create supabase admin client
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    const { userId } = await req.json()

    if (!userId) {
      return new Response(
        JSON.stringify({ error: 'User ID is required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    console.log(`Checking user ${userId} for Google-only provider`)

    // Get user details including providers
    const { data: user, error: userError } = await supabase.auth.admin.getUserById(userId)
    
    if (userError) {
      console.error('Error fetching user:', userError)
      return new Response(
        JSON.stringify({ error: 'Failed to fetch user details' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    if (!user.user) {
      return new Response(
        JSON.stringify({ error: 'User not found' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Check if user has only Google provider (no email provider)
    const identities = user.user.identities || []
    const hasGoogleProvider = identities.some(identity => identity.provider === 'google')
    const hasEmailProvider = identities.some(identity => identity.provider === 'email')

    console.log(`User ${userId} - Google: ${hasGoogleProvider}, Email: ${hasEmailProvider}`)

    if (hasGoogleProvider && !hasEmailProvider) {
      console.log(`Deleting Google-only user ${userId}`)
      
      // Delete from profiles table first
      const { error: profileError } = await supabase
        .from('profiles')
        .delete()
        .eq('user_id', userId)

      if (profileError) {
        console.error('Error deleting profile:', profileError)
      }

      // Delete user from auth
      const { error: deleteError } = await supabase.auth.admin.deleteUser(userId)
      
      if (deleteError) {
        console.error('Error deleting user:', deleteError)
        return new Response(
          JSON.stringify({ error: 'Failed to delete user' }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      console.log(`Successfully deleted Google-only user ${userId}`)
      
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Google-only account deleted successfully',
          deleted: true 
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    } else if (hasGoogleProvider && hasEmailProvider) {
      // User has both providers, check if Google auth is approved
      console.log(`User ${userId} has both providers, checking approval status`)
      
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('approved, google_auth_enabled')
        .eq('user_id', userId)
        .single()

      if (profileError) {
        console.error('Error fetching profile:', profileError)
        return new Response(
          JSON.stringify({ error: 'Failed to fetch profile' }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      // If account is not approved, delete it (regardless of google_auth_enabled flag)
      if (!profile.approved) {
        console.log(`Deleting unapproved Google account for user ${userId}`)
        
        // Delete from profiles table first
        const { error: profDelErr } = await supabase
          .from('profiles')
          .delete()
          .eq('user_id', userId)
        if (profDelErr) {
          console.error('Error deleting profile:', profDelErr)
        }
        
        // Delete user from auth
        const { error: deleteError } = await supabase.auth.admin.deleteUser(userId)
        
        if (deleteError) {
          console.error('Error deleting user:', deleteError)
          return new Response(
            JSON.stringify({ error: 'Failed to delete user' }),
            { 
              status: 500, 
              headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
            }
          )
        }

        console.log(`Successfully deleted unapproved Google user ${userId}`)
        
        return new Response(
          JSON.stringify({ 
            success: true, 
            message: 'Unapproved Google account deleted successfully',
            deleted: true 
          }),
          { 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      console.log(`User ${userId} has valid approved Google account`)
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'User has valid approved Google account',
          deleted: false 
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    } else {
      console.log(`User ${userId} has email provider or no Google provider, not deleting`)
      
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'User has valid providers',
          deleted: false 
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

  } catch (error) {
    console.error('Unexpected error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})