import { useEffect, useState } from "react";
import { z } from "zod";

const configSchema = z.object({ appSlug: z.string() });

/** The GitHub App's name in its address, which the install link needs. Null until known, or if it is not set up. */
export function useAppSlug(): string | null {
  const [slug, setSlug] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/config")
      .then((response) => response.json())
      .then((body) => setSlug(configSchema.parse(body).appSlug || null))
      .catch(() => setSlug(null));
  }, []);

  return slug;
}
