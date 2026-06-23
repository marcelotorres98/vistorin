// Upload direto do browser para o Cloudinary (não passa pelo backend).
// Requer um "unsigned upload preset" criado no painel do Cloudinary com o
// nome definido em NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET.

export async function uploadFoto(file: File): Promise<string> {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !preset) {
    throw new Error("Cloudinary não configurado (cloud name / upload preset).");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", preset);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    { method: "POST", body: formData },
  );

  if (!response.ok) {
    const erro = await response.json().catch(() => null);
    throw new Error(erro?.error?.message ?? "Falha no upload da foto.");
  }

  const data = await response.json();
  return data.secure_url as string;
}
