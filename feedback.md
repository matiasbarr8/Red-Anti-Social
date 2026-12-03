# Feedback del Trabajo Práctico

**Equipo** GordosCompu · `trabajo-practico-2-gordoscompu`  
**Integrantes** Santiago Elías Bravo, Lucas Valentín Telleria y Matías Barrientos

## Resumen General

La entrega implementa el modelo con referencias entre colecciones y separa en middlewares las comprobaciones de existencia de los recursos principales. La documentación explica cómo levantar el replica set que usan para las bajas. La API también incorpora carga de archivos, seguimiento entre usuarios y caché del listado en Redis.

## Fortalezas

1. **Modelo y estrategia de borrado claros.** El diagrama muestra las cinco colecciones y sus referencias. `README-instrucciones.md` detalla por qué las bajas de varios documentos usan transacciones y cómo inicializar MongoDB. En una prueba independiente, borrar un post devolvió `200` y eliminó el comentario que tenía asociado.
2. **Referencias validadas y visibilidad calculada.** Las rutas de alta de comentarios verifican autor y publicación. Comprobé que un comentario histórico persistido se excluye del detalle del post. El límite se configura por entorno y `isVisible` se calcula a partir de la fecha.
3. **Gestión de imágenes y seguimiento implementados.** Una carga multipart con una imagen válida recibió `201`. Las pruebas del proyecto cubren la comprobación de la firma del archivo. El seguimiento tiene operaciones de alta, baja y listado, y el material entregado describe cómo se representa con referencias entre usuarios.

---

## Observaciones

### Validación y comportamiento

#### Un ID inválido en el filtro de publicaciones devuelve un error interno

**Estado** ❌ Confirmado en ejecución  
**Severidad** 🟠 Media  
**Ubicación** `src/routes/postRoutes.js:21–23` y `src/controllers/postControllers.js:28–49`

**Descripción.** Al enviar `GET /posts?userId=no-valido`, el valor se usó directamente como filtro de Mongoose. La API respondió `500`. Los IDs enviados en el path tienen un middleware de formato.

**Impacto.** El cliente recibe un error interno ante un parámetro que puede corregir. El filtro queda con un criterio distinto de otras consultas por ID.

**Recomendación.** Validen el `userId` opcional de la query antes de consultar. Prueben la lista sin filtro, un ID mal formado, un ID válido sin resultados y un ID con publicaciones.

### Bonus de caché

#### El listado conserva el nickName anterior después de actualizar al autor

**Estado** ❌ Confirmado en ejecución  
**Severidad** 🟠 Media  
**Ubicación** `src/controllers/userControllers.js:45–66`, `src/controllers/postControllers.js:32–44` y `src/middlewares/cachePosts.js:3–21`

**Descripción.** El listado cacheado incluye el `nickName` con el que se expandió la referencia al autor. Consulté el listado para llenar la caché, actualicé el nickname con `PATCH /users/:id` y volví a consultar. El cambio de usuario respondió `200`, pero el listado devolvió el nombre anterior. Ese recorrido de actualización no invalida la clave.

**Impacto.** El mismo usuario puede aparecer con un nombre distinto en sus publicaciones durante la vigencia de la entrada.

**Recomendación.** Invaliden el listado cuando cambie un campo de usuario que se devuelve allí. Repitan la prueba con Redis habilitado y verifiquen que la primera lectura posterior al cambio ya muestre el nombre actualizado.

#### La API no termina de arrancar si Redis no está disponible

**Estado** ❌ Confirmado durante la prueba de arranque  
**Severidad** 🟠 Media, con impacto en el acceso al MVP  
**Ubicación** `src/index.js:50–68` y `src/config/redis.js:3–14`

**Descripción.** El servidor espera la conexión a Redis antes de habilitar HTTP. En una prueba con MongoDB disponible y el puerto de Redis cerrado, confirmó la conexión a MongoDB y mantuvo los reintentos de Redis. En los cinco segundos observados, la API no abrió su puerto. El arranque anuncia que continuará sin caché cuando esa conexión falla, pero el reintento impide llegar a esa rama durante la prueba.

**Impacto.** La falta de un servicio del bonus puede dejar inaccesible la API principal.

**Recomendación.** Permitan atender solicitudes con MongoDB mientras Redis intenta conectarse, o establezcan un tiempo máximo para ese paso. Verifiquen que el servidor responda con Redis detenido y que vuelva a usar la caché cuando el servicio esté disponible.

### Documentación y pruebas

#### La colección pierde el hilo al crear el post y depende de un archivo seleccionado manualmente

**Estado** ⚠️ Cobertura parcial  
**Severidad** 🟠 Media  
**Ubicación** `Red-Anti-Social-Postman_collection.json:2551–2592` y `:4111–4144`, `src/routes/userRoutes.js:27–33` y `src/docs/swagger.yaml`

**Descripción.** La colección ejecutó 33 solicitudes. Siete de sus 12 aserciones fallaron y tres scripts informaron errores. En una base vacía, `Create a post` recibió `400` porque el `tagId` quedó vacío. Las solicitudes que usan `postId` heredaron el problema. La carga de imagen también quedó sin un archivo seleccionado en Newman. Funcionó al adjuntar un JPEG en una prueba independiente. Por otra parte, el servidor registra `POST /users/login` y la ruta no aparece en Swagger. La ruta de imágenes recibe multipart y rechazó el alta por URL, un detalle que conviene registrar si ese formato formaba parte del contrato anterior.

**Impacto.** El recorrido automatizado deja sin comprobar operaciones que sí funcionan con datos válidos. La documentación consultable desde la API queda incompleta.

**Recomendación.** Creen el tag antes del post y capturen su ID, o dejen el alta inicial sin etiquetas y asócienlas en un paso posterior. Incluyan un archivo relativo de prueba o indiquen qué solicitudes se deben preparar manualmente. Incorporen la ruta de login a Swagger y a la colección si se mantiene publicada, y expliciten el formato de imágenes en la nota de migración.

## Conclusión

¡Buen trabajo, equipo! La guía de instalación y la separación entre modelos, validaciones y controladores ayudan a seguir el proyecto. Las pruebas independientes mostraron que la carga de imágenes y el borrado con dependencias se pueden recorrer con la configuración documentada.

Prioricen **el arranque sin Redis, la validación del filtro por usuario y la actualización del listado cuando cambia el autor**. Luego ajusten la preparación de Postman para que el recorrido completo vuelva a ser reproducible desde una base vacía.
