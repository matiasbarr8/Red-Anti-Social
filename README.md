# Red Anti-Social — instrucciones de instalación, configuración y uso

## 1. Descripción del proyecto

Red Anti-Social es una API REST desarrollada como parte del trabajo práctico **UnaHur Anti-Social Net**. El proyecto utiliza Node.js y Express para exponer los endpoints, Mongoose como ODM para trabajar con MongoDB, Joi para validar datos, Multer para la carga de imágenes y bcryptjs para hashear contraseñas.

La API permite administrar usuarios, publicaciones, comentarios, imágenes, etiquetas y relaciones de seguimiento entre usuarios. Esta guía explica cómo preparar el entorno, instalar las dependencias, configurar MongoDB, iniciar el servidor, consultar la documentación y probar los endpoints.

## 2. Requisitos previos

Antes de ejecutar el proyecto, se requieren las siguientes herramientas:

- **Node.js** y **npm**.
- **Git**, para descargar el proyecto mediante Git.
- **Docker Desktop** con Docker Compose, para levantar MongoDB y Redis mediante `compose.yaml`.
- **Postman**, opcional, para probar los endpoints.
- Un navegador para consultar Swagger y Mongo Express.

Para comprobar Node.js y npm:

```bash
node --version
npm --version
```

## 3. Descargar el proyecto

Si todavía no existe una copia local, clonar el repositorio y acceder a la carpeta creada:

```bash
git clone https://gitea.unahur.edu.ar/Estrategia-de-persistencia-C2-2026/trabajo-practico-2-gordoscompu.git
cd trabajo-practico-2-gordoscompu
```

Si el proyecto ya está disponible localmente, abrir una terminal en la carpeta raíz, que contiene `package.json`.

## 4. Instalar las dependencias

Desde la carpeta raíz se debe ejecutar:

```bash
npm install
```

El proyecto utiliza, entre otras, las siguientes dependencias:

- `express`: servidor y rutas HTTP.
- `mongoose`: modelado y conexión con MongoDB.
- `joi`: validación de datos.
- `multer`: recepción de archivos de imagen.
- `bcryptjs`: hash de contraseñas nuevas y actualizadas.
- `dotenv`: lectura de variables de entorno.
- `swagger-ui-express` y `yaml`: documentación Swagger.
- `cors`: configuración de acceso entre orígenes.
- `redis`: cliente para almacenar temporalmente respuestas de consultas frecuentes.
- `nodemon`: reinicio automático durante el desarrollo.

Los scripts definidos en `package.json` son:

```bash
npm start       # inicia el servidor
npm run dev     # inicia el servidor con Nodemon
npm test        # ejecuta verificaciones unitarias y de documentación
npm run hash:existing-passwords # convierte contraseñas previas en texto plano
```

## 5. Configurar y levantar MongoDB

La aplicación utiliza MongoDB. A diferencia de la versión del TP1 basada en Sequelize y SQLite/MariaDB, en esta versión la información se almacena en una base de datos documental.

### 5.1. Levantar MongoDB con Docker Compose

Con Docker Desktop en ejecución, ejecutar el siguiente comando desde la carpeta que contiene `compose.yaml`:

```bash
docker compose up -d
```

Esto inicia los servicios definidos en el archivo Compose en segundo plano. MongoDB se expone en el puerto `27017` y Mongo Express en el puerto `8081`. MongoDB se inicia como replica set de un solo nodo porque las bajas que afectan varios documentos utilizan transacciones.

La primera vez que se crea el volumen, inicializar el replica set una sola vez:

```bash
docker compose exec mongodb mongosh --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'localhost:27017'}]})"
```

Para consultar su estado:

```bash
docker compose exec mongodb mongosh --eval "rs.status().ok"
```

El resultado esperado es `1`. No repetir `rs.initiate` si el replica set ya está inicializado.

Para comprobar el estado de los contenedores:

```bash
docker compose ps
```

Para detener los servicios:

```bash
docker compose down
```

**No ejecutar `docker compose down -v` cuando se necesite conservar los datos**, porque la opción `-v` elimina los volúmenes asociados.

### 5.2. Conexión de la aplicación

Crear un archivo `.env` en la raíz del proyecto con esta configuración local:

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/anti-social?replicaSet=rs0
COMMENT_MAX_AGE_MONTHS=6
```

La variable `MONGODB_URI` contiene la URI de conexión a la base `anti-social` y al replica set `rs0`. El servidor HTTP utiliza el puerto `3000`; `COMMENT_MAX_AGE_MONTHS` establece la antigüedad máxima de los comentarios incluidos. Al iniciar, la aplicación crea los índices únicos de usuarios y etiquetas. Si ya existen nicknames o nombres de etiquetas duplicados, hay que resolver esos duplicados antes de poder crear el índice.

Para encontrar nicknames duplicados en una base existente, abrir `mongosh` y ejecutar:

```javascript
use anti-social
db.users.aggregate([
  { $group: { _id: "$nickName", ids: { $push: "$_id" }, cantidad: { $sum: 1 } } },
  { $match: { cantidad: { $gt: 1 } } }
])
```

Revisar los documentos informados y resolver los duplicados antes de iniciar la API; no borrar datos sin decidir cuál registro conservar.

### 5.3. Inspección de la base de datos

Mongo Express se encuentra disponible en:

```text
http://localhost:8081
```

La interfaz permite inspeccionar la base `anti-social` y sus colecciones, entre ellas `users`, `posts`, `comments`, `postimages` y `tags`. La aplicación accede a MongoDB mediante Mongoose; Mongo Express se utiliza como herramienta gráfica de administración e inspección.


### 5.4. Caché de publicaciones con Redis

El proyecto utiliza Redis como caché para reducir las consultas repetidas a MongoDB en el endpoint `GET /posts`. La estrategia implementada es **Cache-Aside**: primero se busca la respuesta en Redis; si no existe, se consulta MongoDB y la respuesta obtenida se almacena temporalmente en Redis.

Redis se ejecuta como un servicio adicional definido en `compose.yaml`:

```yaml
redis:
  image: redis:7-alpine
  container_name: anti-social-redis
  ports:
    - "127.0.0.1:6379:6379"
  restart: unless-stopped
```

La aplicación se conecta mediante la variable de entorno `REDIS_URL`. La configuración local completa del archivo `.env` es:

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/anti-social?replicaSet=rs0
COMMENT_MAX_AGE_MONTHS=6
REDIS_URL=redis://localhost:6379
```

La respuesta de `GET /posts` se almacena con la clave `cache:posts:list` y un tiempo de expiración (TTL) de 60 segundos. Cuando se crea, elimina o modifica información que afecta el listado, el controlador invalida esa clave. La siguiente consulta vuelve a obtener los datos desde MongoDB y genera una nueva entrada en Redis.

Para comprobar el servicio:

```bash
docker compose ps
docker compose exec redis redis-cli PING
```

La respuesta esperada del segundo comando es `PONG`.

Para inspeccionar la respuesta almacenada:

```bash
docker compose exec redis redis-cli GET cache:posts:list
```

Para consultar el tiempo restante de expiración:

```bash
docker compose exec redis redis-cli TTL cache:posts:list
```

Un valor positivo indica que la clave existe y tiene ese número de segundos restantes. `-2` indica que la clave no existe o que ya expiró.

Para comprobar la existencia de la entrada:

```bash
docker compose exec redis redis-cli EXISTS cache:posts:list
```

El resultado `1` indica que la clave existe y `0` que no existe.

La caché se aplica al listado `GET /posts`. Las consultas individuales `GET /posts/:id` no se almacenan en caché en esta implementación.

## 6. Iniciar el servidor

Una vez instaladas las dependencias, disponibles las variables de entorno y levantado MongoDB, iniciar la aplicación desde la raíz del proyecto.

Modo normal:

```bash
npm start
```

Modo desarrollo:

```bash
npm run dev
```

No es necesario ejecutar ambos comandos al mismo tiempo. Con `PORT=3000`, la dirección base de la API es:

```text
http://localhost:3000
```

Si se utiliza otro puerto, reemplazar `3000` en las direcciones correspondientes.

### 6.1. Verificar el inicio

Si la aplicación no inicia, comprobar los siguientes puntos:

- Que la terminal esté ubicada en la carpeta que contiene `package.json`.
- Que se haya ejecutado `npm install`.
- Que Docker esté activo y el contenedor de MongoDB esté levantado.
- Que la URI de conexión apunte al host y puerto correctos.
- Que el nombre de la variable de entorno coincida con el que lee el código.
- Que el puerto HTTP no esté ocupado.

Si aparece `ECONNREFUSED` para `localhost:27017`, comprobar que MongoDB esté en ejecución mediante `docker compose ps`. Si el contenedor no está levantado, ejecutar `docker compose up -d`.

## 7. Arquitectura y flujo de una solicitud

La aplicación separa la recepción de solicitudes HTTP, las rutas, los middlewares, los controladores y el acceso a MongoDB mediante modelos de Mongoose.

De forma general, una solicitud sigue este recorrido:

1. **Cliente HTTP:** Postman, Swagger u otro cliente envía una solicitud.
2. **Express y las rutas:** Express deriva la solicitud a la ruta correspondiente.
3. **Middlewares:** validan parámetros, identificadores y datos, y buscan documentos relacionados cuando corresponde.
4. **Validación con Joi:** los esquemas establecen qué datos acepta cada operación.
5. **Controlador:** ejecuta la lógica de creación, consulta, actualización, asociación o eliminación.
6. **Caché Redis:** en `GET /posts`, el middleware busca primero la respuesta en Redis. Si existe, la devuelve sin consultar MongoDB; si no existe, continúa con el controlador.
7. **Mongoose y MongoDB:** los modelos representan documentos y permiten consultarlos o modificarlos en las colecciones cuando no hay una respuesta disponible en caché.
8. **Respuesta HTTP:** la API devuelve un código de estado y, según la operación, un cuerpo JSON.

## 8. Modelo documental y relaciones

El diagrama del modelo documental se entrega en el archivo `modelo-documental.png`. Muestra las colecciones, los campos principales y las referencias entre documentos.

### 8.1. Colecciones

- **Users:** almacena `nickName`, `email`, `password`, `following` y `followers`. Los arrays `following` y `followers` contienen referencias `ObjectId` a otros usuarios.
- **Posts:** almacena `description`, `userId` y `tags`. `userId` referencia al usuario autor y `tags` es un array de referencias a documentos `Tag`.
- **Comments:** almacena `content`, `userId` y `postId`. Cada comentario referencia al usuario que lo escribió y a la publicación correspondiente.
- **PostImages:** almacena `url` y `postId`. El archivo de imagen se guarda en el sistema de archivos y el documento conserva su ruta.
- **Tags:** almacena `name`, que es único.

Los esquemas utilizan `timestamps: true`, por lo que Mongoose agrega `createdAt` y `updatedAt`.

### 8.2. Justificación: documentos embebidos y referencias

En el modelo implementado no se embeben documentos completos de otras colecciones. Las relaciones se representan mediante referencias `ObjectId`:

- **Usuario–publicaciones:** cada publicación guarda `userId`. Un usuario puede tener muchas publicaciones, por lo que se evita guardar una lista creciente de publicaciones dentro del documento del usuario.
- **Publicación–comentarios:** cada comentario guarda `postId` y `userId`. Los comentarios se almacenan en una colección independiente porque pueden crecer en cantidad y deben poder consultarse y filtrarse por fecha sin cargar todos dentro del documento del post.
- **Publicación–imágenes:** cada imagen tiene su propio documento en `postimages`, con `postId` como referencia. Además, el archivo binario se guarda en el sistema de archivos, mientras MongoDB almacena su URL. Esto permite administrar y borrar imágenes individualmente.
- **Publicación–etiquetas:** `Post.tags` es un array de `ObjectId` que referencia a `Tag`. Así se representa la relación muchos a muchos: un post puede tener varias etiquetas y una etiqueta puede reutilizarse en varios posts, sin duplicar el documento de la etiqueta.
- **Seguimiento entre usuarios:** `following` y `followers` son arrays de `ObjectId` que referencian documentos `User`. La aplicación actualiza ambos lados de la relación al seguir o dejar de seguir a alguien.

Los esquemas también definen virtuals de Mongoose para obtener relaciones sin almacenar arrays duplicados: `User.posts`, `User.comments`, `Post.comments` y `Post.images`. Son relaciones virtuales usadas con consultas como `populate`; no son campos persistidos en el documento.

### 8.3. Qué sucede al modificar o eliminar

Las referencias no generan por sí solas eliminaciones en cascada. En esta implementación, los controladores realizan la limpieza explícitamente:

- **Eliminar un usuario:** en una transacción MongoDB se eliminan sus publicaciones, comentarios e imágenes asociadas, y se quitan sus referencias de seguimiento. Después del commit se intentan borrar los archivos físicos; las rutas que no se pudieron eliminar se devuelven en `filesPendingCleanup`.
- **Eliminar una publicación:** en una transacción MongoDB se eliminan el post, sus comentarios y registros de imágenes. Después del commit se intentan borrar los archivos físicos; las rutas pendientes se devuelven en `filesPendingCleanup`. Las etiquetas no se eliminan porque pueden estar asociadas a otros posts.
- **Eliminar un comentario:** se elimina únicamente ese documento.
- **Eliminar una imagen:** se elimina el documento y se intenta borrar el archivo correspondiente del sistema de archivos.
- **Eliminar una etiqueta:** dentro de una transacción se quita su `ObjectId` de los arrays `tags` de los posts y luego se elimina el documento Tag.

Estas operaciones no son una característica automática de MongoDB. La transacción protege los documentos, pero no puede incluir el sistema de archivos. Si falla el borrado físico, el documento ya fue eliminado y la ruta se informa para limpiar el archivo posteriormente.

### 8.4. Comentarios por fecha

Los comentarios tienen `createdAt` gracias a `timestamps`. El modelo calcula el virtual `isVisible` con `COMMENT_MAX_AGE_MONTHS` (por defecto, seis meses). El detalle del post y la consulta de comentarios por publicación usan ese virtual para filtrar. La variable debe ser un entero mayor o igual a uno; un valor inválido impide iniciar la aplicación.

## 9. Documentación de la API con Swagger

Con el servidor iniciado, Swagger está disponible en:

```text
http://localhost:3000/api-docs
```

Swagger permite consultar los métodos HTTP, rutas, parámetros, cuerpos y respuestas documentadas, y probar las operaciones si están habilitadas. Si se modifica `PORT`, utilizar el puerto correspondiente.

La API mantiene las rutas y operaciones del TP1 en la medida en que están implementadas en el proyecto. El cambio de persistencia implica que los identificadores de MongoDB son `ObjectId` (representados como cadenas hexadecimales en JSON), en lugar de IDs numéricos. Este cambio debe reflejarse en los ejemplos de Swagger y Postman.

## 10. Probar la API con Postman

1. Abrir Postman y seleccionar **Import**.
2. Elegir el archivo de colección entregado con el proyecto.
3. Confirmar que aparezca la colección **Red Anti-Social**.
4. Ejecutar primero las solicitudes `GET` para consultar los documentos existentes.
5. Utilizar los `_id` devueltos por la API en las solicitudes que requieren identificadores.
6. Probar las operaciones `POST`, `PATCH` y `DELETE` de forma individual y controlada.

Los identificadores de MongoDB no son números consecutivos. Son valores `ObjectId`; se debe utilizar el identificador real devuelto por la API o visible en Mongo Express.

Para el recorrido principal, ejecutar **Create a user**, **Create a tag** y luego **Create a post**. La colección guarda automáticamente `userId`, `nickName`, `tagId`, `postId`, `commentId`, `postImageId` y `targetUserId`; las solicitudes relacionadas reutilizan esos valores. Para probar seguimiento, crear también **Create target user**. Las solicitudes de carga de imagen requieren seleccionar un archivo local en el campo `imagen` antes de enviarlas.

La colección incluye casos con resultado esperado: nickname duplicado (`409`), post sin cuerpo (`400`), carga de imagen para un post inexistente (`404`) y baja de una asociación post-tag. En la carga rechazada, el `postId` inexistente ya está configurado. Después de ejecutarla, comprobar que no apareció un archivo nuevo en `uploads/posts`.

No ejecutar toda la colección indiscriminadamente con Collection Runner: algunas solicitudes crean, modifican y eliminan documentos.

## 11. Carga y consulta de imágenes

Para crear una imagen de una publicación desde Postman:

1. Seleccionar la solicitud **Create a post image**.
2. En **Body**, se debe elegir **form-data**.
3. Agregar el campo `imagen` con tipo **File** y seleccionar el archivo.
4. Agregar el campo `postId` con tipo **Text** e indicar el `_id` de una publicación existente.
5. Enviar la solicitud.

No establecer manualmente `Content-Type` para `form-data`; Postman genera el encabezado multipart con su boundary.

La API almacena una ruta relativa como `/uploads/posts/archivo.jpg`. Si el servidor está en `http://localhost:3000`, la URL completa será `http://localhost:3000/uploads/posts/archivo.jpg`. El nombre es ilustrativo: se debe utilizar el valor real devuelto por la API.

El middleware verifica el contenido real del archivo y acepta JPEG, PNG, GIF y WebP de hasta 5 MB. La carga se conserva en memoria hasta que el post y los demás campos pasan las validaciones; luego se escribe en `uploads/posts`. Si falla la creación del registro, el controlador intenta borrar el archivo escrito.

## 12. Recursos y operaciones

Los recursos principales son:

- `/users`: crear, listar, consultar, actualizar y eliminar usuarios.
- `/users/:id/follow/:targetId`: seguir o dejar de seguir a otro usuario.
- `/users/:id/following`: consultar a quién sigue un usuario.
- `/users/:id/followers`: consultar sus seguidores.
- `/posts`: crear, listar, consultar y eliminar publicaciones. El listado admite el parámetro opcional `userId` para filtrar por autor.

### Consulta de publicaciones por usuario

El endpoint `GET /posts` devuelve todas las publicaciones cuando no se envía ningún parámetro. Para obtener únicamente las publicaciones de un usuario, se puede enviar el parámetro opcional `userId` con el `ObjectId` del usuario:

```http
GET /posts?userId=6af2573ffd2611c50ce23782
```

Si el usuario existe pero no tiene publicaciones, la API devuelve `200 OK` con un array vacío (`[]`). El parámetro debe contener un `ObjectId` de MongoDB válido.

Las consultas sin `userId` utilizan la caché Redis `cache:posts:list` (TTL de 60 segundos). Las consultas filtradas por `userId` omiten esa caché y se resuelven directamente en MongoDB.
- `/posts/:id/tags`: asociar etiquetas a una publicación.
- `DELETE /posts/:id/tags/:tagId`: quitar una etiqueta de un post sin borrar el tag ni sus asociaciones con otros posts.
- `/comments`: crear, listar, consultar y eliminar comentarios.
- `/comments/post/:postId`: consultar los comentarios visibles de una publicación usando `isVisible`.
- `/postImages`: subir, listar, consultar y eliminar imágenes.
- `/postImages/post/:postId`: listar las imágenes registradas de una publicación existente.
- `/tags`: crear, listar, consultar y eliminar etiquetas.

Para conocer los parámetros, cuerpos y respuestas exactos de cada operación, se debe consultar Swagger y los archivos de rutas.

## 13. Reglas e identificadores

- Los documentos se identifican mediante `_id` de MongoDB (`ObjectId`).
- Las referencias entre colecciones guardan `ObjectId` del documento relacionado.
- Las publicaciones requieren un usuario existente y las etiquetas que se asocian deben existir.
- Los comentarios requieren referencias a un usuario y una publicación existentes.
- Las imágenes requieren una publicación existente y un archivo JPEG, PNG, GIF o WebP cuyo contenido se valida. El límite es de 5 MB. El archivo se mantiene en memoria mientras se validan los datos y solo se guarda en disco si la solicitud es aceptada.
- Los datos enviados deben respetar los esquemas Joi y los middlewares asociados a las rutas.

## 14. Caché de publicaciones

La caché de Redis se utiliza en las solicitudes `GET /posts` sin el parámetro `userId` para evitar consultar MongoDB en solicitudes repetidas durante el período de validez de la entrada. Las solicitudes `GET /posts?userId=...` omiten la caché y consultan MongoDB directamente.

- **Estrategia:** Cache-Aside.
- **Clave:** `cache:posts:list`.
- **Tiempo de expiración:** 60 segundos.
- **Invalidación:** se elimina la clave cuando se crean o eliminan publicaciones y cuando se agregan o quitan etiquetas de publicaciones o se elimina una etiqueta del catálogo.
- **Comportamiento ante fallas de Redis:** si Redis no está disponible, el middleware continúa con la consulta habitual a MongoDB.

La caché se vuelve a generar cuando llega una nueva solicitud a `GET /posts` y la clave no existe. El TTL limita el tiempo durante el cual una respuesta puede permanecer almacenada sin una nueva consulta.

## 15. Problemas frecuentes

### 15.1. `npm` o `node` no se reconoce

Comprobar que Node.js esté instalado y que la terminal pueda encontrar los ejecutables. Cerrar y volver a abrir la terminal después de la instalación.

### 15.2. MongoDB devuelve `ECONNREFUSED`

Comprobar que Docker Desktop esté activo y ejecutar `docker compose ps`. Si el contenedor no está levantado, ejecutar `docker compose up -d`. Verificar también la URI de conexión y el puerto `27017`.

### 15.3. Postman no puede conectarse a `localhost`

Verificar que el servidor esté iniciado y que la URL utilice el puerto correcto. Si se utiliza Postman Web, seleccionar Postman Desktop Agent o utilizar Postman Desktop para acceder al servidor local.

### 15.4. Una solicitud devuelve `404`

Comprobar que la ruta esté escrita correctamente, que el recurso exista y que el `ObjectId` corresponda al documento que se desea consultar.

### 15.5. Una solicitud devuelve `400`

Revisar los campos obligatorios, los tipos de datos, el formato de los `ObjectId` y las validaciones de Joi.

### 15.6. Una solicitud devuelve `500`

Consultar la terminal donde se ejecuta el servidor. Revisar la conexión a MongoDB, los documentos relacionados y el error registrado. Evitar compartir contraseñas o credenciales al enviar registros de error.

### 15.7. No se puede cargar una imagen

Verificar que el campo se llame `imagen`, que su tipo sea **File**, que `postId` sea **Text** y que el archivo cumpla las restricciones de tipo y tamaño.

## 16. Seguridad y conservación de datos

- No publicar archivos `.env` con credenciales reales.
- Las contraseñas nuevas o actualizadas se guardan con bcrypt y no se incluyen en las respuestas de la API.
- Para convertir contraseñas existentes en texto plano, ejecutar una vez `npm run hash:existing-passwords` con MongoDB disponible. El script omite las contraseñas que ya tienen formato bcrypt.
- No ejecutar `docker compose down -v` si se necesita conservar los datos del volumen de MongoDB.
- Verificar los `ObjectId` antes de ejecutar operaciones que modifiquen o eliminen documentos.
- Ejecutar individualmente las solicitudes destructivas de Postman.
- Conservar copias de seguridad de los datos que deban mantenerse.

## 17. Puesta en marcha rápida

1. Instalar Node.js, npm y Docker Desktop.
2. Clonar el repositorio y abrir una terminal en la carpeta raíz.
3. Ejecutar `npm install`.
4. Levantar MongoDB y Redis con `docker compose up -d`.
5. Si es la primera ejecución, inicializar el replica set siguiendo la sección 5.1.
6. Si la base tiene contraseñas antiguas en texto plano, ejecutar `npm run hash:existing-passwords` una sola vez.
7. Iniciar el backend con `npm run dev` o `npm start`.
8. Acceder a Swagger desde `http://localhost:3000/api-docs`.
9. Importar la colección de Postman entregada con el proyecto.
10. Probar primero los endpoints `GET` y luego las operaciones que modifican datos.

## 18. Archivos de referencia

- `package.json`: metadatos, dependencias y scripts del proyecto.
- `compose.yaml`: servicios de MongoDB, Mongo Express y Redis.
- `.env`: configuración local; no debe compartirse con credenciales reales.
- `modelo-documental.png`: diagrama de colecciones y referencias.
- `Red-Anti-Social-Postman_collection.json`: colección de solicitudes para Postman, si se incluye en la raíz del repositorio.
- `README.md`: consigna principal del trabajo práctico.
- `README-instrucciones.md`: esta guía complementaria de instalación, configuración y uso.

---

**Fin de la guía de instalación y uso.**
