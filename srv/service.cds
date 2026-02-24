service AIService {
    type ExtractResponse {
        text : String;
    }

    action extractInfoFromPDF(pdfBase64 : LargeString) returns ExtractResponse;
}