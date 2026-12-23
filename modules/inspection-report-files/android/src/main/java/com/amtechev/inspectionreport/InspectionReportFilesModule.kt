package com.amtechev.inspectionreport

import android.content.ClipData
import android.content.Intent
import androidx.core.content.FileProvider
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

class InspectionReportFilesModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("InspectionReportFiles")

    AsyncFunction("sharePdf") { filename: String ->
      require(filename.matches(Regex("inspection-report-[A-Za-z0-9_-]+\\.pdf")))
      val activity = appContext.throwingActivity
      val directory = File(activity.cacheDir, "inspection-reports").canonicalFile
      val file = File(directory, filename).canonicalFile
      require(file.parentFile == directory && file.isFile)

      val uri = FileProvider.getUriForFile(activity, "${activity.packageName}.FileSystemFileProvider", file)
      val send = Intent(Intent.ACTION_SEND).apply {
        type = "application/pdf"
        putExtra(Intent.EXTRA_STREAM, uri)
        clipData = ClipData.newRawUri(filename, uri)
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }
      activity.startActivity(Intent.createChooser(send, null))
    }.runOnQueue(Queues.MAIN)
  }
}