import {
  FilterMode,
  ImageFormat,
  MipmapMode,
  Skia,
  TileMode,
  type SkImage,
} from '@shopify/react-native-skia'
import { File, Paths } from 'expo-file-system'
import type { CameraOrientation } from 'react-native-vision-camera'
import { FILM_EFFECT, packUniforms } from './filmShader'
import type { FilmStock } from './stocks'

const DEGREES: Record<CameraOrientation, number> = {
  up: 0,
  right: 90,
  down: 180,
  left: 270,
}

/**
 * Makes the photo upright. Some decoders already apply the EXIF rotation and
 * some do not, so we compare the decoded size with the expected upright size
 * and only rotate when it is still sideways.
 *
 * TODO(device check): confirm the rotation direction on your Pixel, back camera,
 * in portrait and both landscape orientations.
 */
function makeUpright(
  image: SkImage,
  orientation: CameraOrientation,
  sensorWidth: number,
): SkImage {
  const deg = DEGREES[orientation]
  const sideways = deg === 90 || deg === 270
  const alreadyRotated = sideways && image.width() !== sensorWidth
  if (deg === 0 || alreadyRotated) return image

  const outW = sideways ? image.height() : image.width()
  const outH = sideways ? image.width() : image.height()
  const surface = Skia.Surface.MakeOffscreen(outW, outH)
  if (surface == null) throw new Error('Could not allocate rotation surface')
  const canvas = surface.getCanvas()
  canvas.translate(outW / 2, outH / 2)
  canvas.rotate(deg, 0, 0)
  canvas.translate(-image.width() / 2, -image.height() / 2)
  canvas.drawImage(image, 0, 0)
  surface.flush()
  return surface.makeImageSnapshot()
}

/** Runs the film shader over a full-resolution image. */
export function applyFilm(image: SkImage, stock: FilmStock): SkImage {
  const w = image.width()
  const h = image.height()
  const surface = Skia.Surface.MakeOffscreen(w, h)
  if (surface == null) throw new Error('Could not allocate develop surface')

  const imageShader = image.makeShaderOptions(
    TileMode.Clamp,
    TileMode.Clamp,
    FilterMode.Linear,
    MipmapMode.None,
  )
  const shader = FILM_EFFECT.makeShaderWithChildren(
    // A fixed grain seed per photo keeps the final image stable.
    packUniforms(stock, w, h, Math.random()),
    [imageShader],
  )
  const paint = Skia.Paint()
  paint.setShader(shader)

  const canvas = surface.getCanvas()
  canvas.drawRect(Skia.XYWHRect(0, 0, w, h), paint)
  surface.flush()
  return surface.makeImageSnapshot()
}

export interface DevelopInput {
  /** Encoded JPEG bytes from the camera. */
  bytes: ArrayBuffer
  orientation: CameraOrientation
  /** Width of the photo as reported by the camera (before rotation). */
  sensorWidth: number
  stock: FilmStock
}

/**
 * Decode → upright → film → encode → write a JPEG to the cache folder.
 * Returns the file URI, ready to save to the gallery.
 */
export async function developPhoto({
  bytes,
  orientation,
  sensorWidth,
  stock,
}: DevelopInput): Promise<string> {
  const data = Skia.Data.fromBytes(new Uint8Array(bytes))
  const decoded = Skia.Image.MakeImageFromEncoded(data)
  if (decoded == null) throw new Error('Could not decode the photo')

  const upright = makeUpright(decoded, orientation, sensorWidth)
  const developed = applyFilm(upright, stock)
  const jpeg = developed.encodeToBytes(ImageFormat.JPEG, 92)

  const file = new File(Paths.cache, `emulsion-${Date.now()}.jpg`)
  file.create()
  await file.write(jpeg)
  return file.uri
}
