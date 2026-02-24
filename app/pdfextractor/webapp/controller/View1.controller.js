sap.ui.define([
    "sap/ui/core/mvc/Controller"
], (Controller) => {
    "use strict";

    return Controller.extend("pdfextractor.controller.View1", {
        onExtractPress: function () {
            var oFileUploader = this.byId("pdfUploader");
            var oFile = oFileUploader.getFocusDomRef().files[0];
            
            if (!oFile) {
                MessageToast.show("Please select a PDF file first.");
                return;
            }
            this.byId("busyIndicator").setVisible(true);
            this.byId("resultArea").setValue("");

            var reader = new FileReader();
            reader.onload = function (e) {
                
                var base64String = e.target.result.split(',')[1];
                this._sendToCAPBackend(base64String);
            }.bind(this);
            
            reader.readAsDataURL(oFile);
        },

        _sendToCAPBackend: function (base64PDF) {
            var that = this;
            
            fetch("/odata/v4/ai/extractInfoFromPDF", {
                method: "POST",
                headers: { 
                    "Content-Type": "application/json" 
                },
                body: JSON.stringify({ pdfBase64: base64PDF })
            })
            .then(response => response.json())
            .then(data => {
                that.byId("busyIndicator").setVisible(false);
                
                if (data.error) {
                    that.byId("resultArea").setValue("Error: " + data.error.message);
                } else {
                    var responseText = data.text || (data.value && data.value.text) || "No content extracted.";
                    that.byId("resultArea").setValue(responseText);
                }
            })
            .catch(error => {
                that.byId("busyIndicator").setVisible(false);
                that.byId("resultArea").setValue("Critical Error: Could not connect to the backend service.");
                console.error("Fetch Error:", error);
            });
        }
    });
});