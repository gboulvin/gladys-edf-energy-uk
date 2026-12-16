# EDF Energy UK

Tarifas Economy 7 / GoElectric y consumo de su cuenta EDF Energy UK (nube, solo Reino Unido).

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **EDF Energy UK** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** e indique:

- **Número de cuenta**: su número de cuenta EDF Energy (`A-12345678`);
- **Clave de API**: la clave de su cuenta en línea (se guarda como secreto);
- **Intervalo de actualización**: frecuencia de lectura de la cuenta (mínimo 5 minutos, 30 por defecto).

Guarde y use **Probar la conexión** para comprobar las credenciales.

## Uso

El dispositivo **EDF Energy account** aparece en la pestaña Descubrimiento. Créelo para obtener: tarifa de día, tarifa de noche (igual a la de día en una tarifa simple), cargo fijo (en libras) y el último consumo diario en kWh. Los precios son por kWh y por día.

## Escenas y paneles

- Disparadores: **Tarifas modificadas** (variables `tariff_code`, `day_rate`, `night_rate`, `standing_charge`) y **Nuevo consumo diario** (`date`, `kwh`).
- Acción: **Actualizar datos de EDF** lee la cuenta de inmediato y devuelve el código de tarifa, los precios y el último consumo.
- Widget **EDF Energy**: tarifa, precios, consumo diario y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-edf-energy-uk/issues).
