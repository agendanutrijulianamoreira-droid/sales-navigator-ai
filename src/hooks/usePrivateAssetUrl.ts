import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

// Keep the stable source URL in saved designs; temporary signatures are display-only.
export async function resolveAssetUrl(url: string, storagePath?: string): Promise<string> {
  let path = storagePath;
  if (!path) {
    try {
      const parsed = new URL(url);
      const base = new URL(import.meta.env.VITE_SUPABASE_URL);
      if (parsed.origin === base.origin) {
        const match = parsed.pathname.match(/\/storage\/v1\/object\/(?:public|sign)\/assets\/(.+)/);
        if (match) path = decodeURIComponent(match[1]);
      }
    } catch { return url; }
  }
  if (!path) return url;
  const { data, error } = await supabase.storage.from("assets").createSignedUrl(path, 3600);
  if (error || !data?.signedUrl) return "";
  return data.signedUrl;
}

export function usePrivateAssetUrl(url?: string) {
  const [resolved, setResolved] = useState("");
  useEffect(() => {
    let active = true;
    setResolved("");
    if (url) resolveAssetUrl(url).then(value => { if (active) setResolved(value); });
    return () => { active = false; };
  }, [url]);
  return resolved;
}