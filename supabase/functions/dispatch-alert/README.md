# Dispatcher de alertas — PEDIATRÍA HPJRM

Capa segura de salida para alertas de ocupación.

## Secretos de Supabase
- HPJRM_DISPATCH_SECRET
- HPJRM_EMAIL_WEBHOOK_URL
- HPJRM_WHATSAPP_WEBHOOK_URL

Nunca poner estos valores en index.html.

## Estado
La función no simula envíos: si un canal no está configurado devuelve `not_configured`.

Los webhooks permiten conectar una vía de correo gratuita/ya disponible y una vía WhatsApp compatible sin acoplar el sistema a un proveedor específico.

## Payload
```json
{
  "event_id": "...",
  "area": "Respiratorio 1",
  "level": "collapse",
  "percentage": 82,
  "message": "PEDIATRÍA HPJRM · Respiratorio 1 · COLAPSADO (82%)",
  "destinations": [
    {"channel":"email","destination":"destino@example.com","label":"Jefatura"},
    {"channel":"whatsapp","destination":"+53...","label":"Guardia"}
  ]
}
```
