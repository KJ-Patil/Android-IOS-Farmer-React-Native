const fs = require('fs');
const path = require('path');
const { withDangerousMod, withMainApplication } = require('expo/config-plugins');

const PACKAGE_LINE_ANCHOR = '// add(MyReactNativePackage())';
const REGISTER_CALL = 'add(PublicBackupPackage())';

function getPublicBackupModuleSource(packageName) {
  return `package ${packageName}

import android.Manifest
import android.content.ContentUris
import android.content.ContentValues
import android.content.pm.PackageManager
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.util.concurrent.Executors

class PublicBackupModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  private val ioExecutor = Executors.newSingleThreadExecutor()

  override fun getName(): String = NAME

  override fun invalidate() {
    super.invalidate()
    ioExecutor.shutdown()
  }

  @ReactMethod
  fun saveToBackupFolder(fileName: String, content: String, promise: Promise) {
    ioExecutor.execute {
      try {
        val safeName = sanitizeFileName(fileName)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
          val resolver = reactApplicationContext.contentResolver
          val relativePath = "\${Environment.DIRECTORY_DOWNLOADS}/$BACKUP_SUBDIR"
          val values = ContentValues().apply {
            put(MediaStore.Downloads.DISPLAY_NAME, safeName)
            put(MediaStore.Downloads.MIME_TYPE, "application/json")
            put(MediaStore.Downloads.RELATIVE_PATH, relativePath)
            put(MediaStore.Downloads.IS_PENDING, 1)
          }

          val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
            ?: throw IllegalStateException("Could not create backup file in Downloads/$BACKUP_SUBDIR.")

          try {
            resolver.openOutputStream(uri)?.use { stream ->
              stream.write(content.toByteArray(Charsets.UTF_8))
              stream.flush()
            } ?: throw IllegalStateException("Could not open output stream for backup file.")

            val clearPending = ContentValues().apply {
              put(MediaStore.Downloads.IS_PENDING, 0)
            }
            resolver.update(uri, clearPending, null, null)
          } catch (writeErr: Exception) {
            try {
              resolver.delete(uri, null, null)
            } catch (_: Exception) {
            }
            throw writeErr
          }

          val result = Arguments.createMap().apply {
            putString("uri", uri.toString())
            putString("fileName", safeName)
            putString("displayPath", "Downloads/$BACKUP_SUBDIR/$safeName")
          }
          promise.resolve(result)
        } else {
          val hasWritePerm = ContextCompat.checkSelfPermission(
            reactApplicationContext,
            Manifest.permission.WRITE_EXTERNAL_STORAGE
          ) == PackageManager.PERMISSION_GRANTED

          if (!hasWritePerm) {
            promise.reject("PERMISSION_REQUIRED", "Storage permission is required to save backups.")
            return@execute
          }

          @Suppress("DEPRECATION")
          val downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
          val backupDir = File(downloadsDir, BACKUP_SUBDIR)
          if (!backupDir.exists() && !backupDir.mkdirs()) {
            throw IllegalStateException("Could not create Downloads/$BACKUP_SUBDIR directory.")
          }

          val outFile = File(backupDir, safeName)
          outFile.writeText(content, Charsets.UTF_8)

          MediaScannerConnection.scanFile(
            reactApplicationContext,
            arrayOf(outFile.absolutePath),
            arrayOf("application/json"),
            null
          )

          val result = Arguments.createMap().apply {
            putString("uri", Uri.fromFile(outFile).toString())
            putString("fileName", safeName)
            putString("displayPath", "Downloads/$BACKUP_SUBDIR/$safeName")
          }
          promise.resolve(result)
        }
      } catch (e: Exception) {
        promise.reject("E_BACKUP_WRITE", e.message ?: "Failed to save backup file.", e)
      }
    }
  }

  @ReactMethod
  fun listBackupFiles(promise: Promise) {
    ioExecutor.execute {
      try {
        val list = Arguments.createArray()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
          val resolver = reactApplicationContext.contentResolver
          val projection = arrayOf(
            MediaStore.Downloads._ID,
            MediaStore.Downloads.DISPLAY_NAME,
            MediaStore.Downloads.RELATIVE_PATH,
            MediaStore.Downloads.SIZE,
            MediaStore.Downloads.DATE_MODIFIED,
            MediaStore.Downloads.IS_PENDING
          )
          val selection = "\${MediaStore.Downloads.DISPLAY_NAME} LIKE ?"
          val selectionArgs = arrayOf("%.json")
          val sortOrder = "\${MediaStore.Downloads.DATE_MODIFIED} DESC"

          resolver.query(
            MediaStore.Downloads.EXTERNAL_CONTENT_URI,
            projection,
            selection,
            selectionArgs,
            sortOrder
          )?.use { cursor ->
            val idCol = cursor.getColumnIndexOrThrow(MediaStore.Downloads._ID)
            val nameCol = cursor.getColumnIndexOrThrow(MediaStore.Downloads.DISPLAY_NAME)
            val pathCol = cursor.getColumnIndexOrThrow(MediaStore.Downloads.RELATIVE_PATH)
            val sizeCol = cursor.getColumnIndexOrThrow(MediaStore.Downloads.SIZE)
            val dateCol = cursor.getColumnIndexOrThrow(MediaStore.Downloads.DATE_MODIFIED)
            val pendingCol = cursor.getColumnIndexOrThrow(MediaStore.Downloads.IS_PENDING)

            while (cursor.moveToNext()) {
              val isPending = cursor.getInt(pendingCol)
              if (isPending == 1) continue

              val relPath = (cursor.getString(pathCol) ?: "").trim().trimEnd('/')
              val isBackupFolder =
                relPath.equals(BACKUP_SUBDIR, ignoreCase = true) ||
                  relPath.uppercase().endsWith("/$BACKUP_SUBDIR")
              if (!isBackupFolder) continue

              val id = cursor.getLong(idCol)
              val fileName = cursor.getString(nameCol) ?: continue
              val sizeBytes = cursor.getLong(sizeCol)
              if (sizeBytes <= 0L) continue

              val modifiedSec = cursor.getLong(dateCol)
              val contentUri = ContentUris.withAppendedId(
                MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                id
              )

              val item = Arguments.createMap().apply {
                putString("uri", contentUri.toString())
                putString("fileName", fileName)
                putDouble("sizeBytes", sizeBytes.toDouble())
                putDouble("modifiedAtMs", (modifiedSec * 1000L).toDouble())
                putString("displayPath", "Downloads/$BACKUP_SUBDIR/$fileName")
              }
              list.pushMap(item)
            }
          }
          promise.resolve(list)
        } else {
          val hasReadPerm = ContextCompat.checkSelfPermission(
            reactApplicationContext,
            Manifest.permission.READ_EXTERNAL_STORAGE
          ) == PackageManager.PERMISSION_GRANTED || ContextCompat.checkSelfPermission(
            reactApplicationContext,
            Manifest.permission.WRITE_EXTERNAL_STORAGE
          ) == PackageManager.PERMISSION_GRANTED

          if (!hasReadPerm) {
            promise.resolve(list)
            return@execute
          }

          @Suppress("DEPRECATION")
          val downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
          val backupDir = File(downloadsDir, BACKUP_SUBDIR)
          val files = backupDir.listFiles()
            ?.filter { it.isFile && it.name.lowercase().endsWith(".json") && it.length() > 0L }
            ?.sortedByDescending { it.lastModified() }
            ?: emptyList()

          for (file in files) {
            val item = Arguments.createMap().apply {
              putString("uri", Uri.fromFile(file).toString())
              putString("fileName", file.name)
              putDouble("sizeBytes", file.length().toDouble())
              putDouble("modifiedAtMs", file.lastModified().toDouble())
              putString("displayPath", "Downloads/$BACKUP_SUBDIR/\${file.name}")
            }
            list.pushMap(item)
          }
          promise.resolve(list)
        }
      } catch (e: Exception) {
        promise.reject("E_BACKUP_LIST", e.message ?: "Failed to list backup files.", e)
      }
    }
  }

  @ReactMethod
  fun readBackupFile(uriOrPath: String, promise: Promise) {
    ioExecutor.execute {
      try {
        val text = if (uriOrPath.startsWith("content://")) {
          val uri = Uri.parse(uriOrPath)
          reactApplicationContext.contentResolver.openInputStream(uri)?.use { input ->
            input.bufferedReader(Charsets.UTF_8).use { it.readText() }
          } ?: throw IllegalStateException("Could not open backup file.")
        } else {
          val filePath = if (uriOrPath.startsWith("file://")) {
            Uri.parse(uriOrPath).path ?: throw IllegalArgumentException("Invalid file URI.")
          } else {
            uriOrPath
          }
          File(filePath).readText(Charsets.UTF_8)
        }
        promise.resolve(text)
      } catch (e: Exception) {
        promise.reject("E_BACKUP_READ", e.message ?: "Failed to read backup file.", e)
      }
    }
  }

  private fun sanitizeFileName(raw: String): String {
    val base = raw.replace("..", "").replace("/", "_").replace("\\\\", "_").trim()
    return if (base.isNotEmpty()) base else "FarmerLedger_Backup.json"
  }

  companion object {
    const val NAME = "PublicBackupModule"
    private const val BACKUP_SUBDIR = "BACKUP"
  }
}
`;
}

function getPublicBackupPackageSource(packageName) {
  return `package ${packageName}

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class PublicBackupPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? {
    return if (name == PublicBackupModule.NAME) {
      PublicBackupModule(reactContext)
    } else {
      null
    }
  }

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider {
    return ReactModuleInfoProvider {
      mapOf(
        PublicBackupModule.NAME to ReactModuleInfo(
          PublicBackupModule.NAME,
          PublicBackupModule::class.java.name,
          false,
          false,
          false,
          false
        )
      )
    }
  }
}
`;
}

function registerPackageInMainApplication(contents) {
  if (contents.includes(REGISTER_CALL)) {
    return contents;
  }
  if (contents.includes(PACKAGE_LINE_ANCHOR)) {
    return contents.replace(
      PACKAGE_LINE_ANCHOR,
      `${PACKAGE_LINE_ANCHOR}\n          ${REGISTER_CALL}`
    );
  }
  const applyAnchor = 'PackageList(this).packages.apply {';
  if (contents.includes(applyAnchor)) {
    return contents.replace(
      applyAnchor,
      `${applyAnchor}\n          ${REGISTER_CALL}`
    );
  }
  return contents;
}

function writeAndroidBackupFiles(androidProjectRoot, packageName) {
  const pkgPath = path.join(
    androidProjectRoot,
    'app',
    'src',
    'main',
    'java',
    ...packageName.split('.')
  );
  fs.mkdirSync(pkgPath, { recursive: true });
  fs.writeFileSync(
    path.join(pkgPath, 'PublicBackupModule.kt'),
    getPublicBackupModuleSource(packageName),
    'utf8'
  );
  fs.writeFileSync(
    path.join(pkgPath, 'PublicBackupPackage.kt'),
    getPublicBackupPackageSource(packageName),
    'utf8'
  );

  const proguardPath = path.join(androidProjectRoot, 'app', 'proguard-rules.pro');
  if (fs.existsSync(proguardPath)) {
    const current = fs.readFileSync(proguardPath, 'utf8');
    const rule1 = `-keep class ${packageName}.PublicBackupModule { *; }`;
    const rule2 = `-keep class ${packageName}.PublicBackupPackage { *; }`;
    let updated = current;
    if (!updated.includes(rule1)) {
      updated = `${updated.trimEnd()}\n${rule1}\n`;
    }
    if (!updated.includes(rule2)) {
      updated = `${updated.trimEnd()}\n${rule2}\n`;
    }
    if (updated !== current) {
      fs.writeFileSync(proguardPath, updated, 'utf8');
    }
  }
}

module.exports = function withAndroidPublicBackup(config) {
  const packageName = config.android?.package || 'com.farmerledger.app';

  config = withDangerousMod(config, [
    'android',
    async (modConfig) => {
      writeAndroidBackupFiles(modConfig.modRequest.platformProjectRoot, packageName);
      return modConfig;
    },
  ]);

  config = withMainApplication(config, (modConfig) => {
    modConfig.modResults.contents = registerPackageInMainApplication(
      modConfig.modResults.contents
    );
    return modConfig;
  });

  return config;
};

module.exports.writeAndroidBackupFiles = writeAndroidBackupFiles;
module.exports.registerPackageInMainApplication = registerPackageInMainApplication;
